"""Turns a vehicle spec into finished Blender objects (body, tailgate, wheels, cabin)."""

import numpy as np

import carkit as k
from carkit import Curve, Field, prism, smax, smin

DX = 0.010
SHELL = 0.040  # body shell thickness
GROOVE = 0.009  # shut-line depth


def rbox(p, c, half, r):
    """Signed distance to a rounded box."""
    q = [np.abs(p[i] - c[i]) - (half[i] - r) for i in range(3)]
    out = np.sqrt(sum(np.maximum(x, 0) ** 2 for x in q))
    return out + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r


def blob(fn, lo, hi, dx, tris, split=None):
    """Mesh a small implicit shape. Returns (mesh, vertex normals)."""
    ax = k.grid_axes(lo, hi, dx)
    g = np.meshgrid(*ax, indexing="ij")
    f = Field(lo, dx, fn(g))
    me = k.triangulate(f.iso(0.0, tris))
    if split is not None:
        me = k.split_at(me, split)
    return me, f.normal(k.coords(me))


def finish_blob(me, nrm, mats, pick=None):
    c, _ = k.face_data(me)
    idx = pick(c) if pick else np.zeros(len(c), int)
    return k.finish(me, mats, idx, np.ones(len(c), bool), nrm)


def hard(me, mat, bevel=0.0, angle=0.6, segments=2):
    """Finish a plain polygonal solid: optional bevel, smooth below `angle`."""
    if bevel:

        def setup(ob):
            m = ob.modifiers.new("b", "BEVEL")
            m.width, m.segments, m.limit_method, m.angle_limit = bevel, segments, "ANGLE", 0.5

        me = k._apply(me, setup)
    me = k.triangulate(me)
    me.materials.clear()
    me.materials.append(k.material(mat))
    me.polygons.foreach_set("material_index", np.zeros(len(me.polygons), np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.set_sharp_from_angle(angle=angle)
    return me


def _outlines(o):
    """Accept one outline (array or list of points) or a list of outlines."""
    return list(o) if isinstance(o, list) and np.ndim(o[0]) == 2 else [np.asarray(o, float)]


class Car:
    def __init__(self, spec):
        self.spec = spec
        self.parts = []
        self.extra = []  # finished meshes: (name, mesh, group, pivot)
        self.field = self._body_field()
        self._shell()

    # -------------------------------------------------------- body surface

    def _body_field(self):
        sp = self.spec
        lo, hi = (-sp["L"] / 2 - 0.10, -0.10, 0.08), (sp["L"] / 2 + 0.10, 1.06, sp["H"] + 0.10)
        s, t, h = k.grid_axes(lo, hi, DX)

        # small insets so the finished car, plates and cladding included, meets the published size
        nose, tail, side_in = sp["inset"]
        wplan = sp["wplan"](s) - side_in
        W = np.empty((len(s), len(h)))
        kh = [np.broadcast_to(a(s) if callable(a) else a, s.shape) for a, _ in sp["section"]]
        ky = [np.broadcast_to(b(s) if callable(b) else b, s.shape) for _, b in sp["section"]]
        for i in range(len(s)):
            W[i] = wplan[i] - k.pchip([a[i] for a in kh], [b[i] for b in ky], h)
        W = k.blur(k.blur(W, 0.03 / DX, 0), sp.get("section_soft", 0.016) / DX, 1)
        S, H = np.meshgrid(s, h, indexing="ij")
        if "side_extra" in sp:
            W = W + k.blur(k.blur(sp["side_extra"](S, H), 0.007 / DX, 0), 0.007 / DX, 1)
        gs, gh = np.gradient(W, DX)
        side = (np.abs(t)[None, :, None] - W[:, None, :]) / np.sqrt(1 + gs**2 + gh**2)[:, None, :]

        S, T = np.meshgrid(s, t, indexing="ij")
        top = sp["top"](S - sp["glass_wrap"](S) * T**2) - sp["crown"](S) * T**2
        if "top_extra" in sp:
            top = top + k.blur(k.blur(sp["top_extra"](S, T), 0.01 / DX, 0), 0.01 / DX, 1)
        ga, gb = np.gradient(top, DX)
        roof = (h[None, None, :] - top[:, :, None]) / np.sqrt(1 + ga**2 + gb**2)[:, :, None]

        T, H = np.meshgrid(t, h, indexing="ij")
        fr = sp["front"](H) + sp["front_plan"](np.abs(T)) + nose
        if "front_extra" in sp:
            fr = fr + k.blur(k.blur(sp["front_extra"](T, H), 0.008 / DX, 0), 0.008 / DX, 1)
        ga, gb = np.gradient(fr, DX)
        front = (fr[None] - s[:, None, None]) / np.sqrt(1 + ga**2 + gb**2)[None]
        rr = sp["rear"](H) - sp["rear_plan"](np.abs(T)) - tail
        if "rear_extra" in sp:
            rr = rr + k.blur(k.blur(sp["rear_extra"](T, H), 0.008 / DX, 0), 0.008 / DX, 1)
        ga, gb = np.gradient(rr, DX)
        rear = (s[:, None, None] - rr[None]) / np.sqrt(1 + ga**2 + gb**2)[None]

        r = sp["radii"]
        f = smax(side, roof, r["side_top"](s)[:, None, None])
        f = smax(f, front, r["front"])
        f = smax(f, rear, r["rear"])
        f = smax(f, (sp["floor"](s)[:, None, None] - h[None, None, :]), 0.05)
        return Field(lo, DX, f, half=True)

    def iso(self, level, tris=None):
        return self.field.iso(level, tris or self.spec.get("tris", 24000))

    def _shell(self):
        sp = self.spec
        out = self.iso(0.0)
        cav = k.boolean(self.iso(-SHELL, 9000), prism("side", sp["cavity"], -0.09, 1.2), "INTERSECT")
        self.arches = []
        for ax in sp["axles"]:
            r, y = sp["arch_r"], sp["wheel_r"] + sp.get("arch_lift", 0.02)
            self.arches.append((ax, y, r))
            out = k.boolean(out, prism("side", k.arch(ax, y, r), 0.56, 1.3), "DIFFERENCE")
            cav = k.boolean(cav, prism("side", k.arch(ax, y, r + 0.02), 0.54, 1.3), "DIFFERENCE")
        self.shell = k.boolean(out, cav, "DIFFERENCE")

    # -------------------------------------------------------- cutting tools

    def _tool(self, view, outline, span):
        outs = _outlines(outline)
        views = view if isinstance(view, list) else [view] * len(outs)
        spans = span if isinstance(span, list) else [span] * len(outs)
        me = None
        for v, o, sp in zip(views, outs, spans):
            p = prism(v, o, *sp)
            me = p if me is None else k.boolean(me, p, "UNION")
        return me

    def _grown(self, outline, g):
        return [k.grow(o, g) for o in _outlines(outline)]

    def opening(self, view, outline, span):
        """Cut right through the shell and everything already mounted on it."""
        tool = self._tool(view, outline, span)
        self.shell = k.boolean(self.shell, tool, "DIFFERENCE")
        for p in self.parts:
            if overlap(p["me"], tool):
                p["me"] = k.boolean(p["me"], tool, "DIFFERENCE")

    def piece(self, name, mat, view, outline, span, hi=0.0, lo=-0.012, gap=0.0025, carve=True):
        """Inlay: a slab of the body surface between two offsets, cut to an outline."""
        me = k.boolean(self.iso(hi), self._tool(view, outline, span), "INTERSECT")
        me = k.boolean(me, self.iso(lo), "DIFFERENCE")
        # inlays never bridge a wheel opening
        for ax, y, r in self.arches:
            me = k.boolean(me, prism("side", k.arch(ax, y, r), 0.40, 1.3), "DIFFERENCE")
        if carve:
            tool = self._tool(view, self._grown(outline, gap), span)
            tool = k.boolean(tool, self.iso(lo - 0.001), "DIFFERENCE")
            self.shell = k.boolean(self.shell, tool, "DIFFERENCE")
            for p in self.parts:
                if overlap(p["me"], tool):
                    p["me"] = k.boolean(p["me"], tool, "DIFFERENCE")
        self.parts.append(dict(name=name, me=me, mat=mat, hi=hi, lo=lo))

    def groove(self, view, line, span, width=0.0045, only_shell=False):
        tool = self._tool(view, k.stroke(line, width), span)
        tool = k.boolean(tool, self.iso(-GROOVE), "DIFFERENCE")
        self.shell = k.boolean(self.shell, tool, "DIFFERENCE")
        if not only_shell:
            for p in self.parts:
                if p["mat"] in ("cladding", "silver", "gloss_black") and overlap(p["me"], tool):
                    p["me"] = k.boolean(p["me"], tool, "DIFFERENCE")

    # -------------------------------------------------------- finishing

    def _half(self, me):
        me = k.boolean(me, prism("face", k.rect(0, 0, 1.4, 2.2), -3, 3), "INTERSECT")
        me = k.triangulate(me)
        c, n = k.face_data(me)
        return k.drop_faces(me, (np.abs(c[:, 1]) < 2e-5) & (n[:, 1] < -0.9))

    def _finish_shell(self, me):
        me = self._half(me)
        c, n = k.face_data(me)
        # recess floors sit right behind an inlay and are never seen
        f = self.field.sample(c)
        dot = (self.field.normal(c) * n).sum(1)
        me = k.drop_faces(me, (dot > 0.6) & (f < -0.004) & (f > -SHELL + 0.006) & (np.abs(f + GROOVE) > 0.0008))
        c, n = k.face_data(me)
        co = k.coords(me)
        f = self.field.sample(c)
        g = self.field.normal(c)
        dot = (g * n).sum(1)
        outer = (f > -0.004) & (dot > 0.6)
        inner = (f < -SHELL + 0.006) & (dot < -0.6)
        well = np.zeros(len(c), bool)
        for ax, y, r in self.arches:
            d = np.where(c[:, 2] > y, np.hypot(c[:, 0] - ax, c[:, 2] - y), np.abs(c[:, 0] - ax))
            well |= (np.abs(d - r) < 0.012) & (c[:, 1] > 0.5)
            well |= (d < r + 0.01) & (np.abs(c[:, 1] - 0.56) < 0.004)
        cab = self.spec["cavity"]
        room = c[:, 0] > cab[:, 0].min() - 0.01
        deep = (inner | (f < -SHELL - 0.002)) & room
        above = c[:, 2] > self.spec["belt"](c[:, 0])
        floor = (np.abs(c[:, 2] - cab[:, 1].min()) < 0.004) & (n[:, 2] > 0.9)
        mat = np.full(len(c), 1)
        mat[outer] = 0
        mat[deep] = np.where(floor, 4, np.where(above, 2, 3))[deep]
        mat[well & ~outer] = 1
        # underbody
        mat[outer & (n[:, 2] < -0.85) & (c[:, 2] < 0.32)] = 1
        vn = self.field.normal(co)
        # inside faces look inward; duplicate handling is per corner through the face mask
        me2 = k.finish(me, ["paint", "trim", "liner", "dash_dark", "carpet"], mat, outer, vn)
        return me2

    def _finish_piece(self, p):
        me = self._half(p["me"])
        if not len(me.polygons):
            return None
        c, n = k.face_data(me)
        f = self.field.sample(c)
        dot = (self.field.normal(c) * n).sum(1)
        back = (dot < -0.6) & (f < p["lo"] + 0.004)
        back |= (dot > 0.6) & (f < p["hi"] - 0.004) & (np.abs(f + GROOVE) > 0.0008)
        me = k.drop_faces(me, back)
        if not len(me.polygons):
            return None
        c, n = k.face_data(me)
        dot = (self.field.normal(c) * n).sum(1)
        smooth = (dot > 0.6) & (np.abs(self.field.sample(c) - p["hi"]) < 0.004)
        return k.finish(me, [p["mat"]], np.zeros(len(c), int), smooth, self.field.normal(k.coords(me)))

    def emit(self, root):
        """Write body and tailgate objects."""
        sp = self.spec
        tg = sp["tailgate"]
        hinge = tg["hinge"]
        gate = k.add_empty("tailgate", (hinge[0], 0, hinge[1]), root)
        span = (tg["from"], 3.0)
        t_in = prism("face", tg["outline"], *span)
        t_out = prism("face", k.grow(tg["outline"], 0.005), tg["from"] - 0.005, 3.0)
        if "side" in tg:  # keeps the wheel housings with the body when the hatch reaches past them
            t_in = k.boolean(t_in, prism("side", tg["side"], -0.1, 1.2), "INTERSECT")
            t_out = k.boolean(t_out, prism("side", k.grow(tg["side"], 0.005), -0.1, 1.2), "INTERSECT")

        def put(name, me, grp):
            if me is None or not len(me.polygons):
                return
            me = k.mirrored(me)
            if grp == "gate":
                k.set_coords_keep(me, k.coords(me) - np.array([hinge[0], 0, hinge[1]]))
                k.add_object("tailgate_" + name, me, gate, (hinge[0], 0, hinge[1]))
            else:
                k.add_object("body_" + name, me, root)

        put("shell", self._finish_shell(k.boolean(self.shell, t_out, "DIFFERENCE")), "body")
        put("shell", self._finish_shell(k.boolean(self.shell, t_in, "INTERSECT")), "gate")
        for p in self.parts:
            if not len(p["me"].polygons):
                continue
            if overlap(p["me"], t_in):
                q = dict(p, me=k.boolean(p["me"], t_in, "INTERSECT"))
                put(p["name"], self._finish_piece(q), "gate")
                p = dict(p, me=k.boolean(p["me"], t_out, "DIFFERENCE"))
            put(p["name"], self._finish_piece(p), "body")
        for name, me, grp in self.extra:
            if grp == "gate":
                k.set_coords_keep(me, k.coords(me) - np.array([hinge[0], 0, hinge[1]]))
                k.add_object("tailgate_" + name, me, gate, (hinge[0], 0, hinge[1]))
            else:
                k.add_object(grp + "_" + name, me, root)
        return gate

    # -------------------------------------------------------- add-ons in car space

    def add(self, name, me, group="body", mirror=True):
        self.extra.append((name, k.mirrored(k.triangulate_keep(me)) if mirror else me, group))

    def surface(self, view, u, v, guess, level=0.0):
        """Points on the body for 2D view positions (guess = depth to start from)."""
        i, j, d = k.VIEW[view]
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
        p = np.empty((u.size, 3))
        p[:, i], p[:, j], p[:, d] = u.ravel(), v.ravel(), guess
        e = np.zeros(3)
        e[d] = 1e-3
        for _ in range(60):
            f0 = self.field.sample(p) - level
            sl = (self.field.sample(p + e) - level - f0) / 1e-3
            step = np.where(np.abs(sl) < 1e-3, 0, np.clip(f0 / np.where(sl == 0, 1, sl), -0.05, 0.05))
            p[:, d] -= step
            if np.abs(step).max() < 1e-5:
                break
        return p.reshape(u.shape + (3,))


overlap = k.overlap

"""Surface-modelling toolkit used by build_vehicles.py (runs inside Blender's Python).

Working space is (s, t, h) in metres: s = length (nose negative, tail positive),
t = half-width (right-hand side positive), h = height above ground.
A car body is one smooth implicit solid. Every panel, lamp and window is cut out of that
same solid at a small offset, so all parts follow the exact same curvature.
"""

import bmesh
import bpy
import numpy as np
import openvdb as vdb
from mathutils import Matrix

# ---------------------------------------------------------------- curves


def _pchip_slopes(x, y):
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.zeros_like(y)
    if len(x) == 2:
        m[:] = d[0]
        return m
    w1 = 2 * h[1:] + h[:-1]
    w2 = h[1:] + 2 * h[:-1]
    same = d[:-1] * d[1:] > 0
    with np.errstate(divide="ignore", invalid="ignore"):
        m[1:-1] = np.where(same, (w1 + w2) / (w1 / d[:-1] + w2 / d[1:]), 0)
    m[0], m[-1] = d[0], d[-1]
    return m


def pchip(x, y, q):
    x, y, q = np.asarray(x, float), np.asarray(y, float), np.asarray(q, float)
    m = _pchip_slopes(x, y)
    i = np.clip(np.searchsorted(x, q) - 1, 0, len(x) - 2)
    h = x[i + 1] - x[i]
    u = (q - x[i]) / h
    inside = (q >= x[0]) & (q <= x[-1])
    v = (
        (2 * u**3 - 3 * u**2 + 1) * y[i]
        + (u**3 - 2 * u**2 + u) * h * m[i]
        + (-2 * u**3 + 3 * u**2) * y[i + 1]
        + (u**3 - u**2) * h * m[i + 1]
    )
    lo = y[0] + m[0] * (q - x[0])
    hi = y[-1] + m[-1] * (q - x[-1])
    return np.where(inside, v, np.where(q < x[0], lo, hi))


def blur(a, sigma, axis=0):
    """Gaussian blur, sigma in samples, edges extended linearly enough by reflection of value."""
    if sigma <= 0:
        return a
    r = int(np.ceil(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    a = np.moveaxis(a, axis, 0)
    first = 2 * a[:1] - a[r:0:-1]
    last = 2 * a[-1:] - a[-2 : -r - 2 : -1]
    p = np.concatenate([first, a, last])
    out = sum(k[j] * p[j : j + a.shape[0]] for j in range(2 * r + 1))
    return np.moveaxis(out, 0, axis)


class Curve:
    """Smooth 1D curve through (x, y) points; `soft` is the blur radius in metres."""

    def __init__(self, pts, soft=0.03):
        if np.isscalar(pts):
            pts = [(-3, pts), (3, pts)]
        p = np.asarray(pts, float)
        self.x = np.arange(-3.2, 3.2, 0.004)
        self.y = blur(pchip(p[:, 0], p[:, 1], self.x), soft / 0.004)

    def __call__(self, q):
        return np.interp(q, self.x, self.y)


def smax(a, b, k):
    d = np.maximum(k - np.abs(a - b), 0) / k
    return np.maximum(a, b) + d * d * k * 0.25


def smin(a, b, k):
    return -smax(-a, -b, k)


# ---------------------------------------------------------------- implicit field + meshing


class Field:
    """Scalar field on a regular grid, sampled with a C2 cubic B-spline."""

    def __init__(self, origin, dx, values, half=False):
        self.o = np.asarray(origin, float)
        self.dx = dx
        self.v = values.astype(np.float32)
        self.half = half  # only t >= 0 is modelled; the centre cap must not move
        self.cache = {}

    def sample(self, p):
        q = (np.asarray(p, float) - self.o) / self.dx
        i = np.floor(q).astype(int)
        f = q - i
        w = np.stack(
            [(1 - f) ** 3, 3 * f**3 - 6 * f**2 + 4, -3 * f**3 + 3 * f**2 + 3 * f + 1, f**3], 0
        ) / 6.0
        n = self.v.shape
        ix = [np.minimum(np.maximum(i[:, d, None] + np.arange(-1, 3), 0), n[d] - 1) for d in range(3)]
        flat = (ix[0][:, :, None, None] * n[1] + ix[1][:, None, :, None]) * n[2] + ix[2][:, None, None, :]
        val = self.v.ravel()[flat]
        return np.einsum("nabc,an,bn,cn->n", val, w[:, :, 0], w[:, :, 1], w[:, :, 2], optimize=True)

    def grad(self, p):
        e = self.dx * 0.5
        p = np.asarray(p, float)
        g = np.stack(
            [(self.sample(p + d) - self.sample(p - d)) / (2 * e) for d in np.eye(3) * e], 1
        )
        return g

    def normal(self, p):
        g = self.grad(p)
        return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

    def project(self, p, level, steps=4):
        for _ in range(steps):
            g = self.grad(p)
            d = self.sample(p) - level
            step = d / np.maximum((g * g).sum(1), 0.05)
            p = p - g * np.clip(step, -0.01, 0.01)[:, None]
        return p

    def iso(self, level, tris):
        """Closed mesh of {field <= level}, simplified to about `tris` triangles."""
        key = (round(level, 5), tris)
        if key not in self.cache and level != 0 and abs(level) <= 0.0205:
            # thin offsets reuse the base surface: same triangles, moved along the normal
            me = self.iso(0.0, tris)
            co = coords(me)
            free = co[:, 1] > self.o[1] + self.dx * 1.5 if self.half else np.ones(len(co), bool)
            co[free] = self.project(co[free], level, 3)
            set_coords(me, co)
            self.cache[key] = me
        if key not in self.cache:
            grid = vdb.FloatGrid(1.0)
            grid.copyFromArray(self.v)
            pts, quads = grid.convertToQuads(isovalue=float(level))
            pts = pts.astype(float) * self.dx + self.o
            me = mesh_from(pts, quads[:, ::-1])
            if signed_volume(me) < 0:
                me.flip_normals()
            me = decimate(me, tris)
            co = coords(me)
            # vertices on the grid border (centre-plane cap) stay where they are
            free = co[:, 1] > self.o[1] + self.dx * 1.5 if self.half else np.ones(len(co), bool)
            co[free] = self.project(co[free], level)
            set_coords(me, co)
            self.cache[key] = me
        return self.cache[key].copy()


def grid_axes(lo, hi, dx):
    return [np.arange(a, b + dx, dx) for a, b in zip(lo, hi)]


# ---------------------------------------------------------------- mesh helpers


def mesh_from(verts, faces, name="m"):
    me = bpy.data.meshes.new(name)
    verts = np.asarray(verts, np.float32)
    if isinstance(faces, np.ndarray):
        flat, size = faces.astype(np.int32).ravel(), np.full(len(faces), faces.shape[1], np.int32)
    else:
        flat = np.concatenate([np.asarray(f, np.int32) for f in faces])
        size = np.array([len(f) for f in faces], np.int32)
    me.vertices.add(len(verts))
    me.vertices.foreach_set("co", verts.ravel())
    me.loops.add(len(flat))
    me.loops.foreach_set("vertex_index", flat)
    me.polygons.add(len(size))
    me.polygons.foreach_set("loop_start", np.concatenate([[0], np.cumsum(size)[:-1]]).astype(np.int32))
    me.update(calc_edges=True)
    return me


def coords(me):
    a = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


def set_coords(me, co):
    me.vertices.foreach_set("co", np.asarray(co).ravel())
    me.update()


def signed_volume(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    v = bm.calc_volume(signed=True)
    bm.free()
    return v


def _apply(me, setup, extra=None):
    ob = bpy.data.objects.new("tmp", me)
    bpy.context.scene.collection.objects.link(ob)
    if extra:
        bpy.context.scene.collection.objects.link(extra)
    setup(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    out = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(ob)
    if extra:
        bpy.data.objects.remove(extra)
    return out


def decimate(me, tris):
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    if n <= tris:
        return me

    def setup(ob):
        m = ob.modifiers.new("d", "DECIMATE")
        m.ratio = tris / n

    return _apply(me, setup)


def boolean(a, b, op):
    if not len(a.polygons) or not len(b.polygons):
        return a
    if op != "UNION" and not overlap(a, b):
        return a if op == "DIFFERENCE" else bpy.data.meshes.new("empty")
    tool = bpy.data.objects.new("tool", b)

    def setup(ob):
        m = ob.modifiers.new("b", "BOOLEAN")
        m.operation = op
        m.solver = "MANIFOLD"
        m.object = tool

    return _apply(a, setup, tool)


def bbox(me):
    c = coords(me)
    return (c.min(0), c.max(0)) if len(c) else (np.full(3, 9.0), np.full(3, 9.0))


def overlap(a, b):
    a0, a1 = bbox(a)
    b0, b1 = bbox(b)
    return bool(np.all(a0 <= b1) and np.all(b0 <= a1))


def join(meshes):
    bm = bmesh.new()
    for m in meshes:
        bm.from_mesh(m)
    out = bpy.data.meshes.new("join")
    bm.to_mesh(out)
    bm.free()
    return out


# ---------------------------------------------------------------- 2D outlines


def _area(p):
    x, y = p[:, 0], p[:, 1]
    return 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)


def ccw(p):
    p = np.asarray(p, float)
    return p if _area(p) > 0 else p[::-1]


def fillet(p, r, seg=5):
    """Round polygon corners. r is a radius or a per-corner list."""
    p = np.asarray(p, float)
    n = len(p)
    rs = [r] * n if np.isscalar(r) else list(r)
    out = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        u, v = a - b, c - b
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        u, v = u / lu, v / lv
        ang = np.arccos(np.clip(u @ v, -1, 1))
        if rs[i] <= 0 or ang > 3.05:
            out.append(b)
            continue
        d = min(rs[i] / np.tan(ang / 2), lu * 0.45, lv * 0.45)
        p0, p1 = b + u * d, b + v * d
        for k in range(seg + 1):
            w = k / seg
            out.append((1 - w) ** 2 * p0 + 2 * w * (1 - w) * b + w**2 * p1)
    return np.array(out)


def grow(p, g):
    p = ccw(p)
    e = np.roll(p, -1, 0) - p
    keep = np.linalg.norm(e, axis=1) > 1e-6
    p = p[keep]
    e = np.roll(p, -1, 0) - p
    e /= np.linalg.norm(e, axis=1, keepdims=True)
    nrm = np.stack([e[:, 1], -e[:, 0]], 1)
    prev = np.roll(nrm, 1, 0)
    m = nrm + prev
    m /= np.maximum((m * nrm).sum(1, keepdims=True), 0.35)
    return p + m * g


def stroke(line, width):
    """Open polyline to a ribbon outline (mitred)."""
    q = np.asarray(line, float)
    d = np.diff(q, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    n = np.stack([-d[:, 1], d[:, 0]], 1)
    na = np.vstack([n[:1], n])
    nb = np.vstack([n, n[-1:]])
    m = na + nb
    m /= np.maximum((m * nb).sum(1, keepdims=True), 0.4)
    w = np.broadcast_to(np.asarray(width, float).reshape(-1, 1), (len(q), 1)) / 2
    return np.vstack([q + m * w, (q - m * w)[::-1]])


def rect(x0, y0, x1, y1):
    return np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], float)


def circle(cx, cy, r, n=48, r2=None):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.stack([cx + r * np.cos(a), cy + (r2 or r) * np.sin(a)], 1)


def arch(cx, cy, r, n=40, foot=0.0):
    """Wheel-arch opening: half circle on top, straight legs down to `foot`."""
    a = np.linspace(0, np.pi, n)
    arc = np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], 1)
    return np.vstack([[(cx + r, foot)], arc, [(cx - r, foot)]])


VIEW = {"side": (0, 2, 1), "face": (1, 2, 0), "top": (0, 1, 2)}


def prism(view, outline, a, b):
    """Extrude a 2D outline. side: (s,h) along t. face: (t,h) along s. top: (s,t) along h."""
    p = ccw(outline)
    n = len(p)
    i, j, k = VIEW[view]
    v = np.zeros((2 * n, 3))
    v[:n, i], v[:n, j], v[:n, k] = p[:, 0], p[:, 1], a
    v[n:, i], v[n:, j], v[n:, k] = p[:, 0], p[:, 1], b
    faces = [list(range(n))[::-1], list(range(n, 2 * n))]
    faces += [[q, (q + 1) % n, n + (q + 1) % n, n + q] for q in range(n)]
    me = mesh_from(v, faces)
    if signed_volume(me) < 0:
        me.flip_normals()
    return me


# ---------------------------------------------------------------- materials

PALETTE = {
    # name: (rgb, metallic, roughness, extras)
    "paint": ((0.80, 0.79, 0.77), 0.35, 0.28, {"coat": 1.0}),
    "gloss_black": ((0.012, 0.013, 0.015), 0.1, 0.08, {"coat": 1.0}),
    "cladding": ((0.035, 0.037, 0.040), 0.0, 0.62, {}),
    "trim": ((0.010, 0.010, 0.011), 0.0, 0.75, {}),
    "silver": ((0.50, 0.51, 0.52), 0.75, 0.36, {}),
    "chrome": ((0.82, 0.83, 0.84), 1.0, 0.12, {}),
    "glass": ((0.020, 0.026, 0.030), 0.0, 0.03, {"alpha": 0.60}),
    "lens": ((0.60, 0.64, 0.68), 0.0, 0.04, {"alpha": 0.25}),
    "lamp_dark": ((0.030, 0.032, 0.036), 0.4, 0.25, {}),
    "light_front": ((1.0, 1.0, 1.0), 0.0, 0.3, {"emit": (0.93, 0.98, 1.0), "power": 4.0}),
    "light_rear": ((0.70, 0.01, 0.015), 0.0, 0.25, {"emit": (0.85, 0.0, 0.012), "power": 1.0}),
    "reflector": ((0.42, 0.012, 0.016), 0.1, 0.18, {}),
    "tire": ((0.018, 0.018, 0.019), 0.0, 0.85, {}),
    "rim_black": ((0.016, 0.017, 0.019), 0.6, 0.25, {}),
    "rim_silver": ((0.72, 0.73, 0.75), 0.95, 0.22, {}),
    "brake": ((0.30, 0.31, 0.33), 0.9, 0.4, {}),
    "seat": ((0.050, 0.053, 0.060), 0.0, 0.58, {}),
    "seat_insert": ((0.095, 0.100, 0.112), 0.0, 0.66, {}),
    "dash_dark": ((0.030, 0.032, 0.037), 0.0, 0.62, {}),
    "dash_light": ((0.55, 0.53, 0.49), 0.0, 0.7, {}),
    "liner": ((0.42, 0.41, 0.39), 0.0, 0.9, {}),
    "carpet": ((0.045, 0.046, 0.050), 0.0, 0.95, {}),
    "screen": ((0.004, 0.006, 0.010), 0.0, 0.08, {"emit": (0.0, 0.25, 0.36), "power": 0.5}),
    "plate": ((0.86, 0.86, 0.85), 0.0, 0.4, {}),
    "plate_blue": ((0.0, 0.25, 0.55), 0.0, 0.4, {}),
    "plate_text": ((0.01, 0.01, 0.012), 0.0, 0.5, {}),
    "battery": ((0.0, 0.025, 0.115), 0.4, 0.4, {}),
    "battery_cell": ((0.0, 0.40, 0.64), 0.2, 0.35, {}),
    "chassis": ((0.020, 0.021, 0.024), 0.3, 0.7, {}),
}


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    rgb, metal, rough, ex = PALETTE[name]
    m = bpy.data.materials.new(name)
    m.use_backface_culling = True  # exported as single-sided
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if "coat" in ex:
        b.inputs["Coat Weight"].default_value = ex["coat"]
        b.inputs["Coat Roughness"].default_value = 0.04
    if "alpha" in ex:
        b.inputs["Alpha"].default_value = ex["alpha"]
    if "emit" in ex:
        b.inputs["Emission Color"].default_value = (*ex["emit"], 1)
        b.inputs["Emission Strength"].default_value = ex["power"]
    m.diffuse_color = (*rgb, 1)
    return m


# ---------------------------------------------------------------- finishing


def finish(me, mats, face_mat, smooth_mask, normals):
    """Assign material slots and explicit corner normals.

    face_mat: per-face index into mats. smooth_mask: faces that take `normals` (per vertex);
    every other face is shaded flat.
    """
    me.materials.clear()
    for m in mats:
        me.materials.append(material(m))
    me.polygons.foreach_set("material_index", np.asarray(face_mat, np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    nl = len(me.loops)
    vi = np.empty(nl, np.int32)
    me.loops.foreach_get("vertex_index", vi)
    tot = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_total", tot)
    fn = np.empty(len(me.polygons) * 3)
    me.polygons.foreach_get("normal", fn)
    fn = fn.reshape(-1, 3)
    lf = np.repeat(np.arange(len(tot)), tot)
    out = fn[lf]
    s = np.asarray(smooth_mask, bool)[lf]
    out[s] = normals[vi[s]]
    me.normals_split_custom_set([tuple(n) for n in out])
    me.update()
    return me


def face_data(me):
    n = len(me.polygons)
    c, nr = np.empty(n * 3), np.empty(n * 3)
    me.polygons.foreach_get("center", c)
    me.polygons.foreach_get("normal", nr)
    return c.reshape(-1, 3), nr.reshape(-1, 3)


def drop_faces(me, mask):
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.nonzero(mask)[0]], context="FACES")
    bm.to_mesh(me)
    bm.free()
    me.update()
    return me


def split_at(me, h):
    """Insert an edge loop at height h, so a two-tone border comes out straight."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h), plane_no=(0, 0, 1), dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    return triangulate(me)


def triangulate(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    # slivers left by the cuts only waste vertices
    bmesh.ops.dissolve_degenerate(bm, dist=2e-5, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    return me


def mirrored(me):
    """Mirror a finished half across t = 0, keeping corner normals and materials."""
    nl = len(me.loops)
    nrm = np.empty(nl * 3)
    me.corner_normals.foreach_get("vector", nrm)
    nrm = nrm.reshape(-1, 3)
    vi = np.empty(nl, np.int32)
    me.loops.foreach_get("vertex_index", vi)
    mi = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", mi)
    co = coords(me)
    f = vi.reshape(-1, 3)
    n3 = nrm.reshape(-1, 3, 3)
    flip = np.array([1, -1, 1.0])
    allco = np.vstack([co, co * flip])
    allf = np.vstack([f, f[:, ::-1] + len(co)])
    alln = np.vstack([n3, (n3 * flip)[:, ::-1]]).reshape(-1, 3)
    out = mesh_from(allco, allf)
    for m in me.materials:
        out.materials.append(m)
    out.polygons.foreach_set("material_index", np.concatenate([mi, mi]))
    out.polygons.foreach_set("use_smooth", np.ones(len(out.polygons), bool))
    out.normals_split_custom_set([tuple(n) for n in alln])
    out.update()
    return out


# (s, t, h) -> Blender world (x right, y forward, z up); glTF export then yields
# the simulator's axes: +X right-hand side, +Y up, -Z nose.
TO_WORLD = Matrix(((0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))


def add_object(name, me, parent=None, pivot=(0, 0, 0)):
    """Link a mesh (in s,t,h space, relative to pivot) as a world-space object."""
    me.name = name
    if me.has_custom_normals:
        nrm = np.empty(len(me.loops) * 3)
        me.corner_normals.foreach_get("vector", nrm)
        nrm = nrm.reshape(-1, 3)
        rot = np.array(TO_WORLD.to_3x3())
        set_coords(me, coords(me) @ rot.T)
        me.normals_split_custom_set([tuple(n) for n in nrm @ rot.T])
    else:
        me.transform(TO_WORLD)
    ob = bpy.data.objects.new(name, me)
    ob.location = TO_WORLD @ Matrix.Translation(pivot).to_translation()
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
        ob.location = ob.location - parent.location
    return ob


def add_empty(name, pivot=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 0.1
    ob.location = TO_WORLD @ Matrix.Translation(pivot).to_translation()
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
        ob.location = ob.location - parent.location
    return ob


def set_coords_keep(me, co):
    """Move vertices without disturbing stored corner normals (pure translations)."""
    if not me.has_custom_normals:
        return set_coords(me, co)
    nrm = np.empty(len(me.loops) * 3)
    me.corner_normals.foreach_get("vector", nrm)
    set_coords(me, co)
    me.normals_split_custom_set([tuple(n) for n in nrm.reshape(-1, 3)])


def triangulate_keep(me):
    return me if all(len(p.vertices) == 3 for p in me.polygons) else triangulate(me)

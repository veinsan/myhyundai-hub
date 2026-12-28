"""Parts shared by every vehicle: wheels, seats, cockpit, mirrors, emblem, plates."""

import bpy
import numpy as np

import carkit as k
from carkit import smin, smax
from vehicle import blob, finish_blob, hard, rbox


def ss(x, a, b):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def shade_all(me, mat, nrm):
    return finish_blob(me, nrm, [mat])


def box(c, half, mat, bevel=0.01):
    lo, hi = np.array(c, float) - half, np.array(c, float) + half
    return hard(k.prism("side", k.rect(lo[0], lo[2], hi[0], hi[2]), lo[1], hi[1]), mat, bevel)


# ---------------------------------------------------------------- surface decals


def drape(c, view, verts, faces, guess, lift, mat, flip=1):
    """Lay a flat 2D mesh on the body. The body is symmetric, so t < 0 samples |t|."""
    i, j, d = k.VIEW[view]
    verts = np.asarray(verts, float)
    u, v = verts[:, 0], verts[:, 1]
    p = c.surface(view, np.abs(u) if i == 1 else u, np.abs(v) if j == 1 else v, guess)
    out = p + c.field.normal(p) * lift
    if i == 1 or j == 1:
        out[:, 1] *= np.where((u if i == 1 else v) < 0, -1, 1)
    me = k.triangulate(k.mesh_from(out, faces))
    fc, fn = k.face_data(me)
    # triangulate may weld slivers, so look normals up again from the surface
    co = k.coords(me)
    g = c.field.normal(np.stack([co[:, 0], np.abs(co[:, 1]), co[:, 2]], 1))
    g[:, 1] *= np.where(co[:, 1] < 0, -1, 1)
    if (fn * g[[p.vertices[0] for p in me.polygons]]).sum() < 0:
        me.flip_normals()
    return k.finish(me, [mat], np.zeros(len(fc), int), np.ones(len(fc), bool), g)


def ribbons(lines, width, step=0.006):
    """2D quad strips along polylines."""
    V, F = [], []
    for ln in lines:
        q = np.asarray(ln, float)
        seg = np.linalg.norm(np.diff(q, axis=0), axis=1)
        u = np.concatenate([[0], np.cumsum(seg)])
        n = max(2, int(u[-1] / step) + 1)
        w = np.unique(np.concatenate([np.linspace(0, u[-1], n), u]))
        p = np.stack([np.interp(w, u, q[:, 0]), np.interp(w, u, q[:, 1])], 1)
        r = k.stroke(p, width)
        m = len(p)
        b = len(V)
        V += list(r)
        F += [[b + i, b + i + 1, b + 2 * m - 2 - i, b + 2 * m - 1 - i] for i in range(m - 1)]
    return np.array(V), F


def emblem(c, view, center, w, guess, group, mat="chrome", mirror_x=False, lift=0.003):
    """Slanted-H oval, same proportions as the header logo in the web app."""
    h = w * 0.5
    a = np.linspace(0, 2 * np.pi, 41)
    ring = np.stack([0.47 * w * np.cos(a), 0.44 * h * np.sin(a)], 1)
    k1 = lambda pts: np.array([((x - 32) / 64 * w, (17 - y) / 34 * h) for x, y in pts])
    lines = [ring, k1([(17.5, 26.5), (25.5, 7.5)]), k1([(38.5, 26.5), (46.5, 7.5)]),
             k1([(20.5, 19.5), (27.5, 17.3), (36.5, 17.0), (43.5, 14.5)])]
    V, F = ribbons(lines, w * 0.062)
    if mirror_x:
        V = V * (-1, 1)
        F = [f[::-1] for f in F]
    if view == "top":  # (s, t): emblem up points to the windscreen, read from the front
        V = np.stack([center[0] + V[:, 1], center[1] + V[:, 0]], 1)
    else:
        V = V + center
    c.extra.append(("emblem_" + group + view, drape(c, view, V, F, guess, lift, mat), group))


def text_mesh(s, height):
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body, cu.align_x, cu.align_y, cu.size = s, "CENTER", "CENTER", height * 1.4
    cu.resolution_u = 3
    ob = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(ob)
    return me


def plate(c, text, front, h, group, blue, w=0.43, hh=0.135):
    """Number plate standing just proud of the bumper, showing the model name."""
    sgn = -1 if front else 1
    p = c.surface("face", 0.10, h, sgn * (c.spec["L"] / 2 + 0.03))
    s0 = p[0] + sgn * 0.012
    c.extra.append(("plate_back_" + group, box((s0, 0, h), (0.006, w / 2 + 0.012, hh / 2 + 0.012), "gloss_black", 0.004), group))
    c.extra.append(("plate_" + group, box((s0 + sgn * 0.005, 0, h), (0.004, w / 2, hh / 2), "plate", 0.003), group))
    face = s0 + sgn * 0.0095
    if blue:
        c.extra.append(("plate_band_" + group, box((face, 0, h - hh / 2 + 0.018), (0.0006, w / 2 - 0.002, 0.015), "plate_blue", 0), group))
    me = text_mesh(text, 0.058)
    co = k.coords(me).copy()
    x = co[:, 0] * min(1.0, (w - 0.05) / np.ptp(co[:, 0]))
    out = np.stack([np.full(len(co), face + sgn * 0.0008), x, co[:, 1] + h + (0.012 if blue else 0)], 1)
    # read left-to-right from outside: facing the nose, viewer's right is -t
    out[:, 1] = -x if front else x
    k.set_coords(me, out)
    fc, fn = k.face_data(me)
    if (fn[:, 0] * sgn).sum() < 0:
        me.flip_normals()
    c.extra.append(("plate_text_" + group, hard(me, "plate_text"), group))


# ---------------------------------------------------------------- mirrors, handles


def mirror(c, s, h, t=None, size=(0.075, 0.115, 0.072), two_tone=True):
    t = t if t is not None else c.surface("side", s + 0.05, h - 0.08, 0.95)[1]
    cx = (s, t + 0.115, h)

    def fn(g):
        S, T, H = g
        taper = 1 - 0.28 * np.clip((T - t) / 0.24, 0, 1)
        q = [S, T, cx[2] + (H - cx[2]) / taper]
        body = rbox(q, cx, size, 0.045)
        face = (S - (s + 0.045)) # flat glass side
        body = smax(body, face, 0.02)
        arm = rbox(g, (s + 0.01, t + 0.02, h - size[2] - 0.004), (0.030, 0.075, 0.017), 0.012)
        return smin(body, arm, 0.03)

    lo, hi = (s - 0.12, t - 0.09, h - 0.13), (s + 0.12, t + 0.28, h + 0.12)
    me, n = blob(fn, lo, hi, 0.006, 1500, h - 0.028)
    pick = lambda p: np.where((p[:, 2] < h - 0.028) | (p[:, 1] < t + 0.004), 1, np.where(p[:, 0] > s + 0.040, 1, 0)) if two_tone else np.zeros(len(p), int)
    c.add("mirror", finish_blob(me, n, ["paint", "gloss_black"], pick))
    c.add("mirror_led", box((s - 0.063, t + 0.14, h - 0.026), (0.006, 0.075, 0.0035), "light_front", 0.002))


def handle(c, s, h, length=0.17, mat="silver"):
    t = c.surface("side", s, h, 0.93)[1]
    c.piece(f"handle_cup_{s:.2f}", "gloss_black", "side", k.circle(s, h, 0.052, 28, 0.026), (0.5, 1.2), hi=-0.006, lo=-0.016, gap=0.0)
    slope = (c.surface("side", s + 0.08, h, 0.93)[1] - c.surface("side", s - 0.08, h, 0.93)[1]) / 0.16

    def fn(g):
        bow = 0.010 - 0.9 * (g[0] - s) ** 2
        return rbox([g[0], g[1] - slope * (g[0] - s) - bow, g[2]], (s, t + 0.004, h), (length / 2, 0.009, 0.0125), 0.008)

    me, n = blob(fn, (s - length / 2 - 0.02, t - 0.05, h - 0.03), (s + length / 2 + 0.02, t + 0.05, h + 0.03), 0.004, 500)
    c.add(f"handle_{s:.2f}", finish_blob(me, n, [mat]))


# ---------------------------------------------------------------- wheels


def lathe(profile, n, mat, angle=0.5):
    """Revolve (radius, axial) points about the wheel axis (t)."""
    p = np.asarray(profile, float)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    V = np.stack([np.outer(np.cos(a), p[:, 0]), np.broadcast_to(p[:, 1], (n, len(p))), np.outer(np.sin(a), p[:, 0])], 2).reshape(-1, 3)
    m = len(p)
    F = [[i * m + j, i * m + j + 1, ((i + 1) % n) * m + j + 1, ((i + 1) % n) * m + j] for i in range(n) for j in range(m - 1)]
    me = k.mesh_from(V, F)
    fc, fn = k.face_data(me)
    return hard(me, mat, angle=angle)


def spoke(outline, dish, back, mat, bevel=0.004):
    """Extrude a spoke outline (radial x, tangential y) to a dished front face, then bevel."""
    p = k.ccw(outline)
    n = len(p)
    r = np.hypot(p[:, 0], p[:, 1])
    V = np.zeros((2 * n, 3))
    V[:n] = np.stack([p[:, 0], dish(r) - back, p[:, 1]], 1)
    V[n:] = np.stack([p[:, 0], dish(r), p[:, 1]], 1)
    F = [list(range(n)), list(range(n, 2 * n))[::-1]] + [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
    me = k.mesh_from(V, F)
    if k.signed_volume(me) < 0:
        me.flip_normals()
    return hard(me, mat, bevel, 0.5, 1)


def spin(me, i, n):
    a = 2 * np.pi * i / n
    c, s = np.cos(a), np.sin(a)
    me = me.copy()
    co = k.coords(me)
    k.set_coords(me, np.stack([co[:, 0] * c - co[:, 2] * s, co[:, 1], co[:, 0] * s + co[:, 2] * c], 1))
    return me


def merge(meshes):
    """Join finished meshes, keeping materials and corner normals."""
    mats, co, fa, mi, nr, base = [], [], [], [], [], 0
    for me in meshes:
        slot = []
        for m in me.materials:
            if m not in mats:
                mats.append(m)
            slot.append(mats.index(m))
        n = np.empty(len(me.loops) * 3)
        me.corner_normals.foreach_get("vector", n)
        v = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", v)
        x = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get("material_index", x)
        co.append(k.coords(me)); fa.append(v.reshape(-1, 3) + base); nr.append(n.reshape(-1, 3))
        mi.append(np.array(slot)[x]); base += len(me.vertices)
    out = k.mesh_from(np.vstack(co), np.vstack(fa))
    for m in mats:
        out.materials.append(m)
    out.polygons.foreach_set("material_index", np.concatenate(mi).astype(np.int32))
    out.polygons.foreach_set("use_smooth", np.ones(len(out.polygons), bool))
    out.normals_split_custom_set([tuple(q) for q in np.vstack(nr)])
    return out


def rot_poly(p, a):
    p = np.asarray(p, float)
    return np.stack([p[:, 0] * np.cos(a) - p[:, 1] * np.sin(a), p[:, 0] * np.sin(a) + p[:, 1] * np.cos(a)], 1)


def wheel(style, R, rim, width):
    """One wheel centred on the origin, outer face towards +t."""
    w = width / 2
    tire = [(rim - 0.004, -w * 0.80), (rim + 0.012, -w * 0.93), (R * 0.86, -w * 1.0), (R * 0.955, -w * 0.93), (R * 0.988, -w * 0.78)]
    for x in (-0.46, -0.15, 0.15, 0.46):  # four circumferential tread grooves
        e = 0.045
        tire += [(R, w * (x - e)), (R - 0.007, w * (x - e * 0.8)), (R - 0.007, w * (x + e * 0.8)), (R, w * (x + e))]
    tire += [(R * 0.988, w * 0.78), (R * 0.955, w * 0.93), (R * 0.86, w * 1.0), (rim + 0.012, w * 0.93), (rim - 0.004, w * 0.80)]
    parts = [lathe(tire, 72, "tire", 0.7)]
    lip = w * 0.84
    parts.append(lathe([(rim - 0.002, w * 0.78), (rim + 0.004, lip), (rim - 0.008, lip + 0.003), (rim - 0.016, lip - 0.012),
                        (rim - 0.024, lip - 0.05), (rim - 0.034, -w * 0.7)], 72, "rim_black", 0.5))
    parts.append(lathe([(rim - 0.034, -w * 0.7), (0.05, -w * 0.72)], 48, "chassis"))
    parts.append(lathe([(0.03, 0.006), (rim * 0.76, 0.006), (rim * 0.76, -0.016), (0.03, -0.016)], 48, "brake"))
    cal = k.prism("side", k.fillet([(rim * 0.50, -0.075), (rim * 0.86, -0.075), (rim * 0.86, 0.075), (rim * 0.50, 0.075)], 0.02), -0.035, 0.030)
    parts.append(hard(cal, "brake", 0.006))
    dish = lambda r: lip - 0.010 - 0.030 * (1 - np.clip(r / rim, 0, 1)) ** 1.0
    Q = rim - 0.012
    n = 5
    for i in range(n):
        if style == "blade":  # NEIRA: broad black spokes with a machined, swept outer blade
            sp = [(0.045, -0.040), (Q * 0.50, -0.050), (Q * 0.80, -0.085), (Q * 0.985, -0.055), (Q * 0.985, 0.045), (Q * 0.80, 0.040), (Q * 0.45, 0.044), (0.045, 0.040)]
            parts.append(spin(spoke(sp, dish, 0.030, "rim_black"), i, n))
            bl = [(Q * 0.52, -0.012), (Q * 0.80, -0.100), (Q * 0.86, -0.150), (Q * 0.955, -0.105), (Q * 0.995, 0.020), (Q * 0.985, 0.052), (Q * 0.90, 0.052), (Q * 0.84, -0.020)]
            parts.append(spin(spoke(bl, lambda r: dish(r) + 0.007, 0.016, "rim_silver", 0.003), i, n))
        elif style == "fractal":  # IONIQ 5: covered turbine with bent silver edges
            cover = [(0.05, -0.030), (Q * 0.55, -0.085), (Q * 0.94, -0.150), (Q * 0.985, -0.055), (Q * 0.80, 0.045), (Q * 0.55, 0.075), (0.05, 0.045)]
            parts.append(spin(spoke(cover, dish, 0.022, "rim_black"), i, n))
            edge = k.stroke([(Q * 0.20, 0.022), (Q * 0.58, 0.030), (Q * 0.80, 0.100), (Q * 0.955, 0.082)], [0.010, 0.018, 0.030, 0.034])
            parts.append(spin(spoke(edge, lambda r: dish(r) + 0.007, 0.026, "rim_silver", 0.003), i, n))
            fin = k.stroke([(Q * 0.80, 0.100), (Q * 0.95, 0.145)], [0.018, 0.016])
            parts.append(spin(spoke(fin, dish, 0.022, "rim_black", 0.003), i, n))
        else:  # STARGAZER Cartenz: five wide two-tone spokes
            sp = [(0.04, -0.034), (Q * 0.45, -0.034), (Q * 0.985, -0.066), (Q * 0.985, 0.066), (Q * 0.45, 0.034), (0.04, 0.034)]
            parts.append(spin(spoke(sp, lambda r: dish(r) - 0.006, 0.028, "rim_black"), i, n))
            for sg in (-1, 1):
                rail = [(Q * 0.20, sg * 0.010), (Q * 0.45, sg * 0.012), (Q * 0.985, sg * 0.026), (Q * 0.985, sg * 0.068), (Q * 0.45, sg * 0.037), (Q * 0.20, sg * 0.033)]
                parts.append(spin(spoke(rail, dish, 0.020, "rim_silver", 0.003), i, n))
        lug = lathe([(0.0001, dish(0.055) + 0.006), (0.0085, dish(0.055) + 0.006), (0.0095, dish(0.055) - 0.012)], 6, "brake", 0.3)
        k.set_coords(lug, k.coords(lug) + (0.054, 0, 0))
        parts.append(spin(lug, i + 0.5, n))
    cap = dish(0) + 0.010
    parts.append(lathe([(0.0001, cap + 0.004), (0.026, cap + 0.003), (0.034, cap - 0.003), (0.074, cap - 0.012), (0.078, cap - 0.034)], 36, "rim_black", 0.4))
    a = np.linspace(0, 2 * np.pi, 25)
    lines = [np.stack([0.021 * np.cos(a), 0.0115 * np.sin(a)], 1), [(-0.0095, -0.007), (-0.0045, 0.007)], [(0.0045, -0.007), (0.0095, 0.007)], [(-0.0075, -0.001), (0.0075, 0.001)]]
    V, F = ribbons(lines, 0.0026, 0.004)
    me = k.mesh_from(np.stack([-V[:, 0], np.full(len(V), cap + 0.0052), V[:, 1]], 1), F)
    if k.face_data(me)[1][:, 1].sum() < 0:
        me.flip_normals()
    parts.append(hard(me, "chrome"))
    return merge(parts)


def add_wheels(c, root, style, rim, width):
    sp = c.spec
    me = wheel(style, sp["wheel_r"], rim, width)
    ob = None
    for tag, s in zip(("front", "rear"), sp["axles"]):
        t = sp["track"] / 2
        for side, sg in (("right", 1), ("left", -1)):
            if ob is None:
                ob = k.add_object(f"wheel_{tag}_{side}", me, root, (s, t, sp["wheel_r"]))
            else:
                o2 = ob.copy()  # shares mesh data, so the GLB stores one wheel
                o2.name = f"wheel_{tag}_{side}"
                bpy.context.scene.collection.objects.link(o2)
                o2.parent = root
                o2.location = (sg * t, -s, sp["wheel_r"])
                if sg < 0:
                    o2.rotation_euler = (0, 0, np.pi)


# ---------------------------------------------------------------- seats


def _seat(width, depth, back_h, head_h, buckets, thick, slim):
    """Cushion and backrest implicit shapes. Cushion centre at s=0; backrest hinge at origin."""
    bw = width / buckets

    def lobes(T):
        """0 at the middle of each seating position, 1 at its edges."""
        u = (T + width / 2) / bw
        return np.abs((u - np.floor(u)) * 2 - 1)

    def cushion(g):
        S, T, H = g
        e = lobes(T)
        bol = 0.030 * ss(e, 0.55, 0.95) * (1 - 0.6 * slim)
        d = rbox([S, T, H - bol + 0.05 * (S / depth) + 0.012], (0, 0, 0), (depth / 2, width / 2, thick / 2), 0.045)
        seam = 0.006 * np.exp(-(((e - 0.62) / 0.03) ** 2)) + 0.010 * np.exp(-(((e - 1.0) / 0.03) ** 2)) * (buckets > 1)
        flute = 0.0022 * np.cos(S * 2 * np.pi / 0.055) * (e < 0.6)
        return d + (seam + flute) * (H > 0)

    def back(g):
        S, T, H = g
        e = lobes(T)
        tw = 1 - 0.16 * ss(H, back_h * 0.45, back_h)
        bol = 0.042 * ss(e, 0.55, 0.95) * (1 - 0.6 * slim) * (1 - 0.5 * ss(H, back_h * 0.5, back_h))
        lum = 0.018 * np.exp(-(((H - back_h * 0.28) / 0.13) ** 2)) - 0.012 * np.exp(-(((H - back_h * 0.72) / 0.16) ** 2))
        d = rbox([S + bol * (S < 0) + lum * (e < 0.7) * (S < 0), T / tw, H], (0, 0, back_h / 2), (0.058, width / 2, back_h / 2), 0.045)
        seam = 0.006 * np.exp(-(((e - 0.62) / 0.03) ** 2)) + 0.010 * np.exp(-(((e - 1.0) / 0.03) ** 2)) * (buckets > 1)
        flute = 0.0022 * np.cos(H * 2 * np.pi / 0.055) * (e < 0.6)
        return d + (seam + flute) * (S < 0)

    def head(g):
        S, T, H = g
        u = (T + width / 2) / bw
        tc = T - ((np.clip(np.floor(u), 0, buckets - 1) + 0.5) * bw - width / 2) * 0.90
        hw = min(0.135, bw * 0.30)
        return rbox([S + 0.022 - 0.25 * tc**2, tc, H], (0, 0, back_h + 0.035 + head_h / 2), (0.043, hw, head_h / 2), 0.036)

    return cushion, back, head, lobes


def seat_row(c, root, name, s, t, width, depth, back_h, buckets, floor, height, rake, thick=0.13, head_h=0.155, slim=0.0, tris=9000):
    """Adds <name> (sinks when folded) with <name>_base and <name>_back (hinged) children.

    s = rear face of the backrest at hinge height, so callers can butt a row against the cargo bay.
    """
    hinge = (s - 0.075, t, floor + height - 0.02)
    grp = root if name is None else (bpy.data.objects.get(name) or k.add_empty(name, (hinge[0], 0, floor), root))
    cushion, back, head, lobes = _seat(width, depth, back_h, head_h, buckets, thick, slim)
    px = 0.03
    me, n = blob(cushion, (-depth / 2 - px, -width / 2 - px, -thick / 2 - 0.07), (depth / 2 + px, width / 2 + px, thick / 2 + 0.09), 0.010, tris // 3)
    ins = lambda p: ((lobes(p[:, 1]) < 0.6) & (p[:, 2] > 0.02)).astype(int)
    cu = finish_blob(me, n, ["seat", "seat_insert"], ins)
    cs = hinge[0] - depth / 2 + 0.035
    k.set_coords_keep(cu, k.coords(cu) + (0, 0, height - thick / 2 - 0.005))
    legs = []
    for x in (-1, 1):
        lg = box((0, x * width * 0.36, (height - thick) / 2), (depth * 0.40, 0.022, (height - thick) / 2), "chassis", 0.006)
        legs.append(lg)
    k.add_object(f"{name}_base", merge([cu] + legs), grp, (cs, t, floor)).name = f"{name}_base" if t == 0 else f"{name}_base_{'r' if t > 0 else 'l'}"
    me, n = blob(back, (-0.14, -width / 2 - px, -0.03), (0.12, width / 2 + px, back_h + 0.04), 0.010, tris // 2)
    bi = lambda p: ((lobes(p[:, 1]) < 0.6) & (p[:, 0] < -0.02) & (p[:, 2] < back_h * 0.86)).astype(int)
    parts = [finish_blob(me, n, ["seat", "seat_insert"], bi)]
    me, n = blob(head, (-0.12, -width / 2, back_h), (0.09, width / 2, back_h + head_h + 0.08), 0.010, tris // 6)
    parts.append(finish_blob(me, n, ["seat"]))
    for b in range(buckets):
        tc = ((b + 0.5) * width / buckets - width / 2) * 0.90
        for x in (-0.045, 0.045):
            post = lathe([(0.006, -0.05), (0.006, 0.05)], 8, "chrome")
            co = k.coords(post)
            k.set_coords(post, np.stack([co[:, 0], tc + x + co[:, 2], back_h + 0.02 + co[:, 1]], 1))
            parts.append(post)
    ob = k.add_object(f"{name}_back", merge(parts), grp, hinge)
    ob.name = f"{name}_back" if t == 0 else f"{name}_back_{'r' if t > 0 else 'l'}"
    ob.rotation_euler = (rake, 0, 0)
    return ob


# ---------------------------------------------------------------- cockpit


def cockpit(c, root, s0, h0, half_w, light=True, screen=(0.62, 0.135), console=True, floating=True):
    """Dashboard, screens, console and right-hand-drive steering wheel. s0/h0 = dash rear-top edge."""
    fy = c.spec["floor_y"]
    parts = []

    def dash(g):
        S, T, H = g
        bow = 0.05 * (T / half_w) ** 2
        up = rbox([S - bow, T, H], (s0 - 0.20, 0, h0 - 0.075), (0.20, half_w, 0.075), 0.05)
        low = rbox([S - bow, T, H], (s0 - 0.235, 0, h0 - 0.25), (0.165, half_w, 0.15), 0.06)
        return smin(up, low, 0.03)

    me, n = blob(dash, (s0 - 0.46, -half_w - 0.03, h0 - 0.45), (s0 + 0.10, half_w + 0.03, h0 + 0.03), 0.012, 5000, h0 - 0.165)
    parts.append(finish_blob(me, n, ["dash_dark", "dash_light"], (lambda p: (p[:, 2] < h0 - 0.165).astype(int)) if light else None))
    parts.append(box((s0 - 0.012, -0.05, h0 - 0.115), (0.008, half_w * 0.86, 0.007), "silver", 0.003))
    # one wide glass panel, driver side to centre
    w, hh = screen
    parts.append(box((s0 - 0.005, 0.20, h0 + 0.055), (0.012, w / 2, hh / 2), "gloss_black", 0.006))
    parts.append(box((s0 + 0.0075, 0.20 + w * 0.255, h0 + 0.055), (0.001, w * 0.215, hh * 0.40), "screen", 0))
    parts.append(box((s0 + 0.0075, 0.20 - w * 0.245, h0 + 0.055), (0.001, w * 0.225, hh * 0.40), "screen", 0))
    for x in (-half_w + 0.13, -0.17, half_w - 0.10):
        parts.append(box((s0 + 0.012, x, h0 - 0.06), (0.006, 0.065, 0.018), "gloss_black", 0.004))
    if console:
        parts.append(finish_console(s0, fy, h0, floating))
    # steering wheel, tilted 24 degrees
    dc = (s0 + 0.17, half_w * 0.50, h0 - 0.06)
    a = 0.42
    ax = np.array([np.cos(a), 0, np.sin(a)])
    upv = np.array([-np.sin(a), 0, np.cos(a)])

    def sw(g):
        d = [g[i] - dc[i] for i in range(3)]
        x = d[0] * ax[0] + d[2] * ax[2]
        y = d[0] * upv[0] + d[2] * upv[2]
        r = np.sqrt((d[1] / 1.03) ** 2 + (y / 0.97) ** 2)
        rim = np.sqrt((r - 0.178) ** 2 + x**2) - 0.0165
        hub = rbox([x, d[1], y], (-0.02, 0, -0.005), (0.026, 0.068, 0.050), 0.024)
        arm = rbox([x, d[1], y], (-0.012, 0, -0.004), (0.012, 0.17, 0.020), 0.010)
        leg = rbox([x, d[1], y], (-0.012, 0, -0.09), (0.012, 0.026, 0.085), 0.010)
        col = np.sqrt(d[1] ** 2 + y**2) - 0.032
        col = np.maximum(col, np.abs(x + 0.13) - 0.12)
        return np.minimum(smin(smin(rim, arm, 0.02), smin(hub, leg, 0.02), 0.02), col)

    b = np.array([0.30, 0.22, 0.24])
    me, n = blob(sw, np.array(dc) - b, np.array(dc) + (0.12, 0.22, 0.24), 0.007, 4200)
    parts.append(finish_blob(me, n, ["dash_dark"]))
    k.add_object("cabin_cockpit", merge(parts), root)


def finish_console(s0, fy, h0, floating):
    def fn(g):
        S, T, H = g
        top = fy + 0.33 - 0.03 * ss(S, s0 + 0.2, s0 + 0.8)
        body = rbox([S, T, H - (top - fy - 0.33)], (s0 + 0.42, 0, fy + 0.18), (0.46, 0.115, 0.15), 0.05)
        cup = np.minimum(np.hypot(S - s0 - 0.30, T - 0.04), np.hypot(S - s0 - 0.40, T + 0.04)) - 0.036
        cup = np.maximum(cup, (top - 0.055) - H)
        return smax(body, -cup, 0.01)

    me, n = blob(fn, (s0 - 0.08, -0.15, fy), (s0 + 0.92, 0.15, fy + 0.36), 0.010, 2500, fy + 0.22)
    return finish_blob(me, n, ["dash_dark", "dash_light"], lambda p: (p[:, 2] < fy + 0.22).astype(int))


def underfloor(c, root, ev):
    """What the X-ray view shows below the carpet."""
    sp = c.spec
    fa, ra = sp["axles"]
    y = sp["floor_y"] - 0.10
    parts = []
    if ev:
        a, b = fa + 0.50, ra - 0.46
        parts.append(box(((a + b) / 2, 0, y - 0.01), ((b - a) / 2, 0.66, 0.045), "battery", 0.012))
        n = 8
        L = (b - a - 0.08) / n
        for i in range(n):
            for sg in (-1, 1):
                parts.append(box((a + 0.04 + L * (i + 0.5), sg * 0.315, y + 0.040), (L / 2 - 0.012, 0.295, 0.010), "battery_cell", 0.004))
        parts.append(box((ra - 0.02, 0, sp["wheel_r"]), (0.14, 0.24, 0.11), "brake", 0.03))
    else:
        parts.append(box((fa - 0.02, 0.05, 0.58), (0.20, 0.32, 0.20), "brake", 0.03))
        pipe = k.prism("face", k.circle(0.0, y, 0.030, 16), fa + 0.25, ra + 0.66)
        parts.append(hard(pipe, "brake"))
        parts.append(box((ra + 0.56, 0.28, y + 0.035), (0.13, 0.17, 0.05), "brake", 0.04))
        parts.append(box((ra - 0.62, 0, y - 0.01), (0.24, 0.50, 0.075), "battery", 0.03))
    for s in (fa, ra):
        ax = k.prism("side", k.circle(s, sp["wheel_r"], 0.028, 16), -0.62, 0.62)
        parts.append(hard(ax, "chassis"))
    k.add_object("under_chassis", merge(parts), root)


# ---------------------------------------------------------------- roof furniture


def rails(c, s0, s1, t0, mat="silver", lift=0.030):
    s = np.linspace(s0, s1, 22)
    t = t0 - 0.018 * ((s - (s0 + s1) / 2) / ((s1 - s0) / 2)) ** 2
    co = c.surface("top", s, t, c.spec["H"] - 0.08)
    up = lift * np.minimum(ss(s, s0, s0 + 0.28), 1 - ss(s, s1 - 0.26, s1))
    ring = [(-0.016, -0.02), (0.016, -0.02), (0.016, 0.010), (0.010, 0.018), (-0.010, 0.018), (-0.016, 0.010)]
    V = [(p[0], p[1] + a, p[2] + u + b) for p, u in zip(co, up) for a, b in ring]
    m = len(ring)
    F = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(len(s) - 1) for j in range(m)]
    F += [list(range(m))[::-1], [(len(s) - 1) * m + j for j in range(m)]]
    me = k.mesh_from(V, F)
    if k.signed_volume(me) < 0:
        me.flip_normals()
    c.add("rail", hard(me, mat, angle=0.7))


def antenna(c, s, mat="gloss_black"):
    h = c.surface("top", s + 0.09, 0.0, c.spec["H"])[2] - 0.012
    fin = [(s, h), (s + 0.045, h + 0.045), (s + 0.13, h + 0.066), (s + 0.175, h + 0.064), (s + 0.185, h - 0.01)]
    c.extra.append(("antenna", hard(k.prism("side", fin, -0.016, 0.016), mat, 0.008), "body"))


def spoiler(c, s0, tail, half, mat="paint", thick=0.034, slope=0.12, lamp=True, slots=False):
    """Roof visor on the tailgate. It leaves the roof flush at s0 and ends at `tail`."""
    top_of, crown = c.spec["top"], c.spec["crown"]
    base = float(top_of(s0))

    def fn(g):
        S, T, H = g
        T = np.abs(T)
        top = base - slope * (S - s0) - crown(s0) * T**2 + 0.003 + 0.013 * ss(S, s0, s0 + 0.06)
        slab = np.maximum(H - top, (top - thick - 0.12 * np.clip(tail - S, 0, 1)) - H)
        slab = smax(slab, S - (tail - 0.10 * T**2), 0.018)
        slab = smax(slab, T - half, 0.03)
        if slots:
            slab = np.maximum(slab, -rbox([S, T, H], (tail - 0.115, 0.27, base - 0.03), (0.030, 0.17, 0.2), 0.02))
        return np.maximum(slab, s0 - S)

    me, n = blob(fn, (s0 - 0.02, -half - 0.05, base - slope * (tail - s0) - 0.14), (tail + 0.03, half + 0.05, base + 0.03), 0.008, 3000)
    c.extra.append(("spoiler", finish_blob(me, n, [mat]), "gate"))
    if lamp:
        h = base - slope * (tail - s0) + 0.016 - thick * 0.55
        c.extra.append(("stop_lamp", box((tail + 0.001, 0, h), (0.004, 0.16, 0.006), "light_rear", 0.002), "gate"))


def wiper(c, h, length=0.34):
    p = c.surface("face", np.array([0.0, length]), np.array([h, h + 0.03]), 2.3)
    a, b = p[0] + (0.010, 0, 0), p[1] + (0.010, 0, 0)
    c.extra.append(("wiper", hard(k.prism("face", k.stroke([a[1:], b[1:]], [0.018, 0.008]), min(a[0], b[0]) - 0.006, max(a[0], b[0]) + 0.012), "trim", 0.003), "gate"))


def lettering(c, s, h, height, guess, mat="brake", group="gate"):
    """Rear badge text draped on the tailgate."""
    me = k.triangulate(text_mesh(s, height))
    co = k.coords(me)
    f = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", f)
    c.extra.append(("lettering", drape(c, "face", np.stack([co[:, 0], co[:, 1] + h], 1), f.reshape(-1, 3), guess, 0.004, mat), group))


def ridge(x, up, down):
    """Crisp crease profile: 1 on the line, falling linearly over `up` above and `down` below."""
    return np.maximum(0, 1 - np.where(x > 0, x / up, -x / down))


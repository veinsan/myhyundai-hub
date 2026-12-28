"""Builds 3 Class-A OpenVDB-sculpted interior GLBs & .blend files using the exact same
carkit.py + vehicle.py + common.py SDF automotive modelling engine as the car exteriors!

Every major organic surface (wraparound curved dashboard, blended steering wheel & airbag hub,
concave carved door handle dishes & armrests, Universal Island / bridge center consoles with
real carved cupholder cavities, curved L-shaped satin aluminum cradle, rounded screen bezels)
is generated from continuous C2 B-spline Signed Distance Fields (OpenVDB `blob()` + `smin`/`smax`
+ exact analytical vertex normals), combined with precision UV-mapped Retina display/climate/button
quads populated at runtime by `src/components/three/InteriorTextures.ts` (0 embedded GLB images,
100% CSP-safe).

Coordinate convention inside this script: exact same `(s, t, h)` car space as `carkit.py`:
  s = longitudinal (nose negative, tail positive) -> exported as Three.js +Z
  t = lateral (right-hand Indonesian driver side positive) -> exported as Three.js +X
  h = height above ground (up positive) -> exported as Three.js +Y

Outputs:
  - blender/interior-ioniq5.blend           -> public/models/interior-ioniq5.glb
  - blender/interior-neira-ev.blend         -> public/models/interior-neira-ev.glb
  - blender/interior-stargazer-cartenz.blend -> public/models/interior-stargazer-cartenz.glb

Original car GLBs (`ioniq5.glb`, `neira-ev.glb`, `stargazer-cartenz.glb`) are NEVER modified.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import bmesh
import bpy
import numpy as np

import carkit as k
import common as C
from carkit import smax, smin
from vehicle import blob, finish_blob, hard, rbox

MODELS = os.path.join(HERE, "..", "public", "models")

# Extend carkit's PBR palette with exact automotive interior materials matching IMG_0705.jpeg & Hyundai Indonesia specs
INTERIOR_PALETTE = {
    "mat_leather_charcoal": ((0.036, 0.038, 0.043), 0.0, 0.56, {}),
    "mat_leather_dark_mid": ((0.062, 0.066, 0.072), 0.0, 0.60, {}),
    "mat_leather_cloud": ((0.78, 0.76, 0.73), 0.0, 0.64, {}),
    "mat_leather_wheel": ((0.030, 0.032, 0.036), 0.0, 0.46, {}),
    "mat_bezel_white": ((0.86, 0.855, 0.835), 0.04, 0.24, {"coat": 0.6}),
    "mat_bezel_black": ((0.012, 0.013, 0.016), 0.10, 0.08, {"coat": 1.0}),
    "mat_satin_alu": ((0.58, 0.60, 0.63), 0.85, 0.28, {}),
    "mat_chrome": ((0.84, 0.85, 0.87), 1.0, 0.12, {}),
    "mat_dark_trim": ((0.022, 0.024, 0.028), 0.04, 0.48, {}),
    "mat_rubber_mat": ((0.018, 0.019, 0.022), 0.0, 0.85, {}),
    "mat_carpet_dark": ((0.016, 0.017, 0.020), 0.0, 0.96, {}),
    "mat_a_pillar_light": ((0.76, 0.76, 0.75), 0.0, 0.88, {}),
    "mat_mirror_glass": ((0.50, 0.54, 0.58), 0.95, 0.04, {}),
    "mat_ambient_blue": ((0.16, 0.46, 0.92), 0.0, 0.22, {"emit": (0.18, 0.50, 0.98), "power": 1.8}),
    "mat_ambient_ice": ((0.14, 0.68, 0.88), 0.0, 0.22, {"emit": (0.16, 0.72, 0.94), "power": 1.4}),
    "mat_hazard_red": ((0.72, 0.06, 0.06), 0.0, 0.22, {"emit": (0.88, 0.08, 0.08), "power": 1.3}),
    # Named UV texture slots enriched at runtime by src/components/three/InteriorTextures.ts
    "ui_dual_screen": ((0.92, 0.93, 0.95), 0.04, 0.14, {}),
    "ui_climate_panel": ((0.04, 0.05, 0.06), 0.08, 0.16, {}),
    "ui_sw_left": ((0.02, 0.025, 0.03), 0.06, 0.22, {}),
    "ui_sw_right": ((0.02, 0.025, 0.03), 0.06, 0.22, {}),
    "mat_pixel_trim": ((0.24, 0.26, 0.29), 0.35, 0.42, {}),
    "mat_pedal_metal": ((0.68, 0.70, 0.74), 0.88, 0.26, {}),
}


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    k.PALETTE.update(INTERIOR_PALETTE)


def apply_box_uvs(me, scale=2.6):
    """Assigns clean box-projected UVs in `(s, t, h)` space so procedural leather bump maps tile seamlessly."""
    bm = bmesh.new()
    bm.from_mesh(me)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        nx, ny, nz = abs(f.normal.x), abs(f.normal.y), abs(f.normal.z)
        for loop in f.loops:
            co = loop.vert.co
            if nz >= nx and nz >= ny:
                u, v = co.x * scale, co.y * scale
            elif nx >= ny:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(me)
    bm.free()
    return me


def blob_splits(fn, lo, hi, dx, tris, splits):
    """Same as vehicle.blob(), but inserts multiple clean horizontal split planes before computing analytical SDF normals."""
    ax = k.grid_axes(lo, hi, dx)
    g = np.meshgrid(*ax, indexing="ij")
    f = k.Field(lo, dx, fn(g))
    me = k.triangulate(f.iso(0.0, tris))
    for h in splits:
        me = k.split_at(me, h)
    return me, f.normal(k.coords(me))


def finish_uv_blob(me, nrm, mats, pick=None, uv_scale=2.6):
    out = finish_blob(me, nrm, mats, pick)
    return apply_box_uvs(out, scale=uv_scale)


def uv_quad_sth(name, center_sth, width_t, height_h, tilt_rad, mat_name, curve_depth=0.0, segs=1):
    """Creates a rear-facing (+s normal, facing the seated driver!) UV-mapped quad in `(s, t, h)` space.
    Left edge (-t) maps to U=0, right edge (+t) maps to U=1; bottom (-h) maps to V=0, top (+h) maps to V=1.
    `tilt_rad > 0` tilts the top edge forward (-s) so the screen faces slightly UP toward the driver's eyes!
    """
    s0, t0, h0 = center_sth
    ct, st = math.cos(tilt_rad), math.sin(tilt_rad)
    cols = max(1, segs)

    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    v_bot, v_top = [], []
    for i in range(cols + 1):
        u = i / cols
        dt = (u - 0.5) * width_t
        # Optional driver-wrapping concave curve (edges curve gently toward +s / driver)
        ds_curve = curve_depth * ((2.0 * u - 1.0) ** 2) if curve_depth != 0.0 else 0.0
        for dh, arr in ((-height_h * 0.5, v_bot), (height_h * 0.5, v_top)):
            # Rotate (ds=0, dh) so normal (+1, 0, 0) tilts upward toward +h by tilt_rad
            s = s0 + ds_curve - dh * st
            h = h0 + dh * ct
            arr.append(bm.verts.new((s, t0 + dt, h)))

    for i in range(cols):
        # Winding order so face normal points toward +s (towards driver sitting at higher s!)
        f = bm.faces.new((v_bot[i], v_bot[i + 1], v_top[i + 1], v_top[i]))
        u0, u1 = i / cols, (i + 1) / cols
        for loop, uv in zip(f.loops, ((u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0))):
            loop[uv_layer].uv = uv
        f.smooth = True

    bm.to_mesh(me)
    bm.free()
    me.materials.append(k.material(mat_name))
    me.polygons.foreach_set("material_index", np.zeros(len(me.polygons), np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.update()
    return me


def rounded_ring_sth(name, center_sth, width_t, height_h, corner_r, tube_r, mat_name, tilt_rad=0.0, plane="face"):
    """Builds a precision closed rounded-rectangle metallic bezel ring in `(s, t, h)` space.
    plane="face": lies in (t, h) plane tilted by tilt_rad (e.g. IONIQ 5 airbag satin trim ring).
    plane="top":  lies horizontally in (s, t) plane (e.g. cupholder satin-chrome lip).
    """
    s0, t0, h0 = center_sth
    ct, st = math.cos(tilt_rad), math.sin(tilt_rad)
    c_segs, t_segs = 10, 14

    hw = width_t * 0.5 - corner_r
    hh = height_h * 0.5 - corner_r
    corners = [
        (hw, hh, 0.0, math.pi * 0.5),
        (-hw, hh, math.pi * 0.5, math.pi),
        (-hw, -hh, math.pi, math.pi * 1.5),
        (hw, -hh, math.pi * 1.5, math.pi * 2.0),
    ]
    pts2d = []
    for cx, cy, a0, a1 in corners:
        for i in range(c_segs):
            a = a0 + (a1 - a0) * (i / c_segs)
            pts2d.append((cx + math.cos(a) * corner_r, cy + math.sin(a) * corner_r))

    bm = bmesh.new()
    rings = []
    n = len(pts2d)
    for i in range(n):
        p0, p1, p2 = pts2d[(i - 1) % n], pts2d[i], pts2d[(i + 1) % n]
        tx, ty = p2[0] - p0[0], p2[1] - p0[1]
        tl = max(1e-6, math.hypot(tx, ty))
        nx, ny = ty / tl, -tx / tl
        ring = []
        for j in range(t_segs):
            ang = (j / t_segs) * math.pi * 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            u = p1[0] + nx * tube_r * ca
            v = p1[1] + ny * tube_r * ca
            w = tube_r * sa
            if plane == "face":
                s = s0 + w * ct - v * st
                t = t0 + u
                h = h0 + w * st + v * ct
            else:
                s = s0 + v
                t = t0 + u
                h = h0 + w
            ring.append(bm.verts.new((s, t, h)))
        rings.append(ring)

    for i in range(n):
        r0, r1 = rings[i], rings[(i + 1) % n]
        for j in range(t_segs):
            j1 = (j + 1) % t_segs
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.smooth = True

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if k.signed_volume(me) < 0:
        me.flip_normals()
    return hard(apply_box_uvs(me, 4.0), mat_name, angle=0.9)


def add_stainless_pedals(root, s_dash, driver_t, fy):
    """Sculpted stainless steel brake & accelerator pedals with UV rubber stripes + grooved dead-pedal footrest."""
    # Dead pedal footrest
    dp = C.box((s_dash - 0.03, driver_t - 0.175, fy + 0.135), (0.012, 0.036, 0.105), "mat_rubber_mat", 0.004)
    # Tilt pedals ergonomically toward driver (+s)
    def tilt_mesh(me, center, ang):
        co = k.coords(me)
        c = np.array(center)
        d = co - c
        ca, sa = math.cos(ang), math.sin(ang)
        ns = d[:, 0] * ca - d[:, 2] * sa
        nh = d[:, 0] * sa + d[:, 2] * ca
        k.set_coords(me, np.stack([ns + c[0], co[:, 1], nh + c[2]], 1))
        return apply_box_uvs(me, 5.0)

    k.add_object("dead_pedal", tilt_mesh(dp, (s_dash - 0.03, driver_t - 0.175, fy + 0.135), 0.45), root)

    # Brushed steel brake & organ accelerator pedals with UV rubber stripe face
    br = C.box((s_dash - 0.01, driver_t - 0.04, fy + 0.145), (0.008, 0.052, 0.034), "mat_pedal_metal", 0.004)
    k.add_object("pedal_brake", tilt_mesh(br, (s_dash - 0.01, driver_t - 0.04, fy + 0.145), 0.42), root)
    k.add_object("pedal_brake_uv", uv_quad_sth("pedal_brake_uv", (s_dash - 0.001, driver_t - 0.04, fy + 0.148), 0.096, 0.060, 0.42, "mat_pedal_metal"), root)

    ac = C.box((s_dash - 0.05, driver_t + 0.095, fy + 0.135), (0.008, 0.027, 0.078), "mat_pedal_metal", 0.004)
    k.add_object("pedal_accel", tilt_mesh(ac, (s_dash - 0.05, driver_t + 0.095, fy + 0.135), 0.48), root)
    k.add_object("pedal_accel_uv", uv_quad_sth("pedal_accel_uv", (s_dash - 0.041, driver_t + 0.095, fy + 0.138), 0.048, 0.145, 0.48, "mat_pedal_metal"), root)


def add_overhead_furniture(root, inner_t, belt_h, roof_h, ws_top_s, has_sunroof=True, has_rear_ac=False):
    """Frameless auto-dimming rearview mirror, overhead SOS dome console, sun visors, B-pillars,
    panoramic roof frame or STARGAZER sculpted rear AC pod. Grouped under `overhead_cutaway_hide`
    so X-Ray top-down mode hides overhead elements cleanly while exterior & POV show them in full detail.
    """
    ov = k.add_empty("overhead_cutaway_hide", (0, 0, 0), root)
    mir_s = ws_top_s - 0.14
    mir_h = roof_h - 0.138

    # Sculpted frameless rearview mirror via OpenVDB blob
    def mirror_fn(g):
        S, T, H = g
        body = rbox(g, (mir_s, 0.0, mir_h), (0.012, 0.118, 0.030), 0.009)
        stem = rbox([S + 0.45 * (H - mir_h), T, H], (mir_s - 0.025, 0.0, mir_h + 0.055), (0.010, 0.010, 0.055), 0.007)
        return smin(body, stem, 0.010)

    me, n = blob(mirror_fn, (mir_s - 0.08, -0.14, mir_h - 0.05), (mir_s + 0.04, 0.14, roof_h), 0.005, 1600)
    k.add_object("rearview_mirror", finish_uv_blob(me, n, ["mat_bezel_black"]), ov)
    k.add_object("rearview_glass", C.box((mir_s + 0.012, 0.0, mir_h), (0.0015, 0.112, 0.025), "mat_mirror_glass", 0.001), ov)

    # Overhead Bluelink SOS & LED map lamp console
    k.add_object("overhead_console", C.box((mir_s + 0.09, 0.0, roof_h - 0.026), (0.11, 0.095, 0.015), "mat_a_pillar_light", 0.007), ov)
    for sg in (-1, 1):
        k.add_object(f"map_lamp_{sg}", C.box((mir_s + 0.09, sg * 0.048, roof_h - 0.042), (0.026, 0.021, 0.002), "mat_bezel_white", 0.001), ov)
        # Folded sun visors
        k.add_object(f"visor_{sg}", C.box((mir_s + 0.03, sg * inner_t * 0.48, roof_h - 0.040), (0.072, 0.18, 0.009), "mat_a_pillar_light", 0.006), ov)
        # Sculpted B-pillar interior trim behind Row 1
        bp_h = (roof_h - 0.05) - (belt_h - 0.36)
        k.add_object(f"b_pillar_{sg}", C.box((0.22, sg * (inner_t - 0.035), (belt_h - 0.36) + bp_h * 0.5), (0.048, 0.024, bp_h * 0.5), "mat_a_pillar_light", 0.010), ov)

    if has_sunroof:
        for sg in (-1, 1):
            k.add_object(f"sunroof_rail_{sg}", C.box((0.24, sg * inner_t * 0.62, roof_h - 0.020), (0.56, 0.025, 0.011), "mat_dark_trim", 0.004), ov)
        k.add_object("sunroof_cross_f", C.box((-0.30, 0.0, roof_h - 0.020), (0.028, inner_t * 0.62, 0.011), "mat_dark_trim", 0.004), ov)
        k.add_object("sunroof_cross_r", C.box((0.78, 0.0, roof_h - 0.020), (0.028, inner_t * 0.62, 0.011), "mat_dark_trim", 0.004), ov)

    if has_rear_ac:
        # Smooth sculpted STARGAZER roof-mounted rear AC blower console via OpenVDB blob!
        def ac_pod(g):
            return rbox(g, (0.24, 0.0, roof_h - 0.038), (0.125, 0.235, 0.032), 0.022)

        me, n = blob(ac_pod, (0.08, -0.27, roof_h - 0.09), (0.40, 0.27, roof_h), 0.007, 1400)
        k.add_object("rear_ac_pod", finish_uv_blob(me, n, ["mat_a_pillar_light"]), ov)
        for vt in (-0.14, 0.0, 0.14):
            k.add_object(f"rear_ac_vent_{vt:.2f}", C.box((0.362, vt, roof_h - 0.045), (0.010, 0.046, 0.015), "mat_dark_trim", 0.003), ov)


def save_interior(name):
    """Saves both the native Blender `.blend` source file (matching friend's workflow) and plain binary GLB with UVs."""
    bpy.context.preferences.filepaths.save_version = 0
    blend_path = os.path.join(HERE, f"{name}.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path, compress=True)
    os.makedirs(MODELS, exist_ok=True)
    glb_path = os.path.join(MODELS, f"{name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_materials="EXPORT",
        export_apply=True,
        export_skins=False,
        export_morph=False,
    )
    print(f"Built {name}.blend ({os.path.getsize(blend_path)//1024} KB) & {name}.glb ({os.path.getsize(glb_path)//1024} KB)")


# ==============================================================================
# 1. HYUNDAI IONIQ 5 — CLASS-A OPENVDB INTERIOR MATCHING IMG_0705.jpeg
# ==============================================================================
def build_ioniq5():
    reset_scene()
    root = k.add_empty("interior_ioniq5")

    fy = 0.315
    belt_h = 1.148
    roof_h = 1.535
    inner_t = 0.745
    s0 = -0.80  # Front face of dash facing driver (+s); cowl extends forward to windshield s=-1.045
    driver_t = 0.360

    # --- 1. OPENVDB CURVED WRAPAROUND CHARCOAL LEATHERETTE DASHBOARD ---
    # Parabolic automotive bow wraps gently toward driver at left/right doors, with carved vent channel & glovebox recess!
    def dash_fn(g):
        S, T, H = g
        bow = 0.055 * (T / inner_t) ** 2
        Sf = S - bow
        # Sculpted upper anti-glare cowl sweeping cleanly up to windshield sill (H = 1.135)
        upper = rbox([Sf, T, H], (s0 - 0.14, 0.0, belt_h - 0.072), (0.165, inner_t, 0.062), 0.036)
        # Forward protruding mid dashboard brow (holds ribbed passenger vent on left, center vents in middle)
        mid = rbox([Sf, T, H], (s0 - 0.09, 0.0, belt_h - 0.158), (0.135, inner_t, 0.056), 0.026)
        # Recessed lower glovebox & knee bolster
        lower = rbox([Sf, T, H], (s0 - 0.13, 0.0, belt_h - 0.285), (0.120, inner_t - 0.01, 0.105), 0.036)
        body = smin(smin(upper, mid, 0.022), lower, 0.025)
        # Carve recessed horizontal vent channel on passenger left side (T < -0.15)
        vent_groove = rbox([Sf, T, H], (s0 + 0.032, -0.44, belt_h - 0.160), (0.026, 0.285, 0.026), 0.008)
        body = smax(body, -vent_groove, 0.008)
        # Subtle glovebox shut-line groove on lower left
        glove_cut = rbox([Sf, T, H], (s0 - 0.005, -0.39, belt_h - 0.215), (0.012, 0.24, 0.005), 0.002)
        return smax(body, -glove_cut, 0.004)

    me, n = blob(dash_fn, (s0 - 0.34, -inner_t - 0.03, belt_h - 0.42), (s0 + 0.10, inner_t + 0.03, belt_h + 0.02), 0.009, 9500)
    k.add_object("i5_dashboard", finish_uv_blob(me, n, ["mat_leather_charcoal"]), root)

    # Horizontal ribbed passenger air-vent slats + chrome adjuster tab inside carved passenger channel
    for i in range(4):
        vh = (belt_h - 0.178) + i * 0.0115
        k.add_object(f"i5_pvent_slat_{i}", C.box((s0 + 0.044, -0.43, vh), (0.005, 0.265, 0.0022), "mat_satin_alu", 0.001), root)
    k.add_object("i5_pvent_tab", C.box((s0 + 0.050, -0.57, belt_h - 0.160), (0.007, 0.012, 0.009), "mat_chrome", 0.002), root)
    k.add_object("i5_glove_latch", C.box((s0 - 0.002, -0.28, belt_h - 0.236), (0.006, 0.036, 0.010), "mat_dark_trim", 0.003), root)

    # Plush dark carpeted front footwell mat
    k.add_object("i5_front_carpet", C.box((-0.62, 0.0, fy + 0.006), (0.34, inner_t - 0.02, 0.006), "mat_carpet_dark", 0.002), root)

    # --- 2. OPENVDB FLOATING OFF-WHITE BEZEL DUAL 12.3" PANORAMIC DISPLAY ---
    scr_s, scr_t, scr_h = s0 + 0.065, 0.185, belt_h - 0.032
    scr_tilt = 0.09  # Tilts screen face slightly UP toward driver's eyes!

    def screen_housing_fn(g):
        S, T, H = g
        ds, dh = S - scr_s, H - scr_h
        ct, st = math.cos(scr_tilt), math.sin(scr_tilt)
        ls = ds * ct + dh * st
        lh = -ds * st + dh * ct
        return rbox([ls, T - scr_t, lh], (0.0, 0.0, 0.0), (0.011, 0.432, 0.084), 0.008)

    me, n = blob(screen_housing_fn, (scr_s - 0.04, scr_t - 0.46, scr_h - 0.11), (scr_s + 0.04, scr_t + 0.46, scr_h + 0.11), 0.006, 3600)
    k.add_object("i5_white_housing", finish_uv_blob(me, n, ["mat_bezel_white"], uv_scale=1.5), root)
    # Crisp 2048x512 Retina UV-mapped IONIQ 5 white-theme OS display (flush on +s face of white bezel!)
    k.add_object(
        "i5_dual_screen_uv",
        uv_quad_sth("i5_dual_screen_uv", (scr_s + 0.0118, scr_t - 0.032, scr_h), 0.762, 0.144, scr_tilt, "ui_dual_screen"),
        root,
    )
    # Signature magnetic accessory pad on far right of white housing
    k.add_object(
        "i5_magnetic_pad",
        uv_quad_sth("i5_magnetic_pad", (scr_s + 0.0112, scr_t + 0.388, scr_h), 0.060, 0.136, scr_tilt, "mat_a_pillar_light"),
        root,
    )

    # --- 3. CENTER VENT BAR + SINGLE CONTINUOUS OPENVDB CURVED L-SHAPED SATIN ALUMINUM CRADLE + CLIMATE STACK ---
    k.add_object("i5_center_vents", C.box((s0 + 0.044, -0.012, belt_h - 0.155), (0.012, 0.185, 0.022), "mat_bezel_black", 0.004), root)
    k.add_object("i5_hazard_btn", C.box((s0 + 0.056, -0.012, belt_h - 0.155), (0.003, 0.013, 0.009), "mat_hazard_red", 0.002), root)
    for vt in (-0.11, 0.08):
        k.add_object(f"i5_cvent_tab_{vt:.2f}", C.box((s0 + 0.056, vt, belt_h - 0.155), (0.005, 0.011, 0.007), "mat_chrome", 0.002), root)

    # Exact continuous curved L-shaped satin aluminum trim cradle wrapping left edge and sweeping right under center vents!
    def alu_cradle_fn(g):
        S, T, H = g
        horiz = rbox(g, (s0 + 0.058, -0.005, belt_h - 0.214), (0.022, 0.205, 0.011), 0.007)
        vert = rbox(g, (s0 + 0.052, -0.204, belt_h - 0.176), (0.018, 0.009, 0.048), 0.006)
        return smin(horiz, vert, 0.014)

    me, n = blob(alu_cradle_fn, (s0 + 0.01, -0.24, belt_h - 0.25), (s0 + 0.10, 0.23, belt_h - 0.11), 0.005, 2800)
    k.add_object("i5_alu_cradle", finish_uv_blob(me, n, ["mat_satin_alu"], uv_scale=3.0), root)

    # Gloss-black sculpted capacitive climate stack + UV-mapped Retina 18.0° / 23.0° / EV START-STOP UI!
    clim_s, clim_t, clim_h, clim_tilt = s0 + 0.062, -0.005, belt_h - 0.268, 0.22
    def clim_fn(g):
        S, T, H = g
        ds, dh = S - clim_s, H - clim_h
        ct, st = math.cos(clim_tilt), math.sin(clim_tilt)
        ls = ds * ct + dh * st
        lh = -ds * st + dh * ct
        return rbox([ls, T - clim_t, lh], (0.0, 0.0, 0.0), (0.016, 0.196, 0.047), 0.008)

    me, n = blob(clim_fn, (clim_s - 0.05, -0.22, clim_h - 0.07), (clim_s + 0.05, 0.22, clim_h + 0.07), 0.005, 2200)
    k.add_object("i5_climate_body", finish_uv_blob(me, n, ["mat_bezel_black"]), root)
    k.add_object("i5_climate_uv", uv_quad_sth("i5_climate_uv", (clim_s + 0.0168, clim_t, clim_h), 0.376, 0.082, clim_tilt, "ui_climate_panel"), root)
    # Brushed chrome lower edge trim lip
    k.add_object("i5_climate_lip", C.box((clim_s + 0.012, clim_t, clim_h - 0.046), (0.006, 0.194, 0.0035), "mat_satin_alu", 0.002), root)

    # Sculpted OpenVDB lower center USB / 12V storage pod on flat E-GMP floor!
    def usb_pod_fn(g):
        S, T, H = g
        body = rbox(g, (s0 + 0.03, 0.0, fy + 0.145), (0.075, 0.072, 0.125), 0.032)
        pocket = rbox(g, (s0 + 0.088, 0.0, fy + 0.125), (0.052, 0.048, 0.082), 0.018)
        return smax(body, -pocket, 0.010)

    me, n = blob(usb_pod_fn, (s0 - 0.06, -0.09, fy), (s0 + 0.13, 0.09, fy + 0.29), 0.006, 2600)
    k.add_object("i5_lower_usb_pod", finish_uv_blob(me, n, ["mat_leather_charcoal"]), root)
    k.add_object("i5_12v_cap", C.box((s0 + 0.072, -0.025, fy + 0.228), (0.005, 0.012, 0.012), "mat_satin_alu", 0.004), root)

    # --- 4. OPENVDB ORGANIC TWO-SPOKE IONIQ 5 STEERING WHEEL (SEAMLESS SPOKES + SQUIRCLE AIRBAG + 7-O'CLOCK DRIVE MODE!) ---
    dc = np.array([s0 + 0.215, driver_t, belt_h - 0.128])
    sw_a = 0.34  # Tilted 19.5 deg upward toward driver's eyes!
    ax = np.array([math.cos(sw_a), 0.0, math.sin(sw_a)])
    upv = np.array([-math.sin(sw_a), 0.0, math.cos(sw_a)])

    def i5_sw_fn(g):
        d = [g[i] - dc[i] for i in range(3)]
        x = d[0] * ax[0] + d[2] * ax[2]     # normal toward driver (+x faces driver)
        y = d[0] * upv[0] + d[2] * upv[2]   # wheel vertical
        t = d[1]                             # wheel horizontal
        r = np.sqrt((t / 1.01) ** 2 + (y / 0.99) ** 2)
        # Smooth organic leather rim + subtle ergonomic 10 & 2 o'clock thumb contours!
        thumb = 0.004 * np.exp(-((np.abs(t) - 0.145) / 0.030) ** 2 - ((y - 0.088) / 0.032) ** 2)
        rim = np.sqrt((r - 0.174) ** 2 + x**2) - (0.018 + thumb)
        # Signature IONIQ 5 large rounded-squircle airbag pad
        hub = rbox([x, t, y], (-0.008, 0.0, -0.010), (0.024, 0.074, 0.066), 0.024)
        # ONLY 2 sculpted horizontal spokes flowing seamlessly into rim & hub via smin!
        spokes = rbox([x, t, y], (-0.006, 0.0, 0.004), (0.013, 0.168, 0.023), 0.010)
        # 7-o'clock curved arm & circular Drive Mode satellite pod!
        dm_arm = rbox([x, t + 0.048 + 0.45 * (y + 0.048), y], (-0.004, 0.0, -0.048), (0.008, 0.014, 0.036), 0.006)
        dm_pod = np.maximum(np.hypot(t + 0.094, y + 0.068) - 0.022, np.abs(x - 0.004) - 0.011)
        # Steering column shroud extending forward into dash
        col = np.maximum(np.hypot(t, y) - 0.050, np.abs(x + 0.12) - 0.11)
        wheel_body = smin(smin(rim, spokes, 0.020), smin(hub, smin(dm_arm, dm_pod, 0.010), 0.014), 0.018)
        return np.minimum(wheel_body, col)

    me, n = blob(i5_sw_fn, dc - (0.28, 0.22, 0.22), dc + (0.08, 0.22, 0.22), 0.006, 7500)
    k.add_object("i5_steering_wheel", finish_uv_blob(me, n, ["mat_leather_wheel"], uv_scale=4.0), root)

    # Signature crisp satin-aluminum perimeter ring around IONIQ 5 squircle airbag + 4 subtle pixel dots!
    ring_c = dc + ax * 0.017 + upv * (-0.010)
    k.add_object("i5_airbag_ring", rounded_ring_sth("i5_airbag_ring", tuple(ring_c), 0.140, 0.124, 0.042, 0.0030, "mat_satin_alu", tilt_rad=sw_a), root)
    for pt in (-0.024, -0.008, 0.008, 0.024):
        pc = dc + ax * 0.0175 + np.array([0.0, pt, 0.0]) + upv * (-0.005)
        k.add_object(f"i5_sw_px_{pt:.3f}", C.box(tuple(pc), (0.0018, 0.003, 0.003), "mat_satin_alu", 0.0005), root)

    # Gloss-black UV-mapped switch pods on left & right horizontal spokes + chrome Drive Mode ring + SBW twist stalk
    for tag, side_t, mat in (("l", -0.108, "ui_sw_left"), ("r", 0.108, "ui_sw_right")):
        pc = dc + ax * 0.012 + np.array([0.0, side_t, 0.0]) + upv * 0.004
        k.add_object(f"i5_pod_{tag}", uv_quad_sth(f"i5_pod_{tag}", tuple(pc), 0.060, 0.042, sw_a, mat), root)
    dm_c = dc + ax * 0.016 + np.array([0.0, -0.094, 0.0]) + upv * (-0.068)
    k.add_object("i5_dm_ring", rounded_ring_sth("i5_dm_ring", tuple(dm_c), 0.042, 0.042, 0.020, 0.0024, "mat_satin_alu", tilt_rad=sw_a), root)
    # Column Shift-by-Wire twist stalk at 4-o'clock + tucked metal paddles
    sbw_c = dc + ax * (-0.048) + np.array([0.0, 0.145, 0.0]) + upv * (-0.062)
    k.add_object("i5_sbw_stalk", C.box(tuple(sbw_c), (0.014, 0.036, 0.015), "mat_chrome", 0.006), root)
    for sg in (-1, 1):
        pad_c = dc + ax * (-0.040) + np.array([0.0, sg * 0.118, 0.0]) + upv * 0.010
        k.add_object(f"i5_paddle_{sg}", C.box(tuple(pad_c), (0.005, 0.018, 0.026), "mat_satin_alu", 0.002), root)

    # --- 5. OPENVDB DETACHED "UNIVERSAL ISLAND" CONSOLE WITH REAL CARVED TWIN CUPHOLDER WELLS! ---
    # Width = 0.184 m fits cleanly in gap between row1_base_l (-0.095) and row1_base_r (+0.095) with ZERO clipping!
    def island_fn(g):
        S, T, H = g
        # Smooth tapered lower sliding island base + plush rounded charcoal leather armrest lid
        base = rbox(g, (-0.05, 0.0, fy + 0.185), (0.31, 0.092, 0.155), 0.035)
        arm = rbox(g, (0.04, 0.0, fy + 0.365), (0.21, 0.091, 0.052), 0.036)
        deck = rbox(g, (-0.28, 0.0, fy + 0.338), (0.095, 0.088, 0.030), 0.020)
        body = smin(smin(base, arm, 0.022), deck, 0.016)
        # Carve REAL deep twin circular cupholder cavities directly into the Universal Island deck!
        c1 = np.maximum(np.hypot(S + 0.285, T - 0.039) - 0.035, (fy + 0.280) - H)
        c2 = np.maximum(np.hypot(S + 0.285, T + 0.039) - 0.035, (fy + 0.280) - H)
        return smax(body, -np.minimum(c1, c2), 0.007)

    me, n = blob(island_fn, (-0.42, -0.11, fy), (0.30, 0.11, fy + 0.44), 0.007, 5200)
    k.add_object("i5_universal_island", finish_uv_blob(me, n, ["mat_leather_charcoal"]), root)
    k.add_object("i5_cup_chrome_lip", rounded_ring_sth("i5_cup_chrome_lip", (-0.285, 0.0, fy + 0.368), 0.152, 0.120, 0.046, 0.0026, "mat_satin_alu", plane="top"), root)

    # --- 6. OPENVDB SCULPTED DOOR CARDS (CARVED OVAL CHROME HANDLE DISHES + ARMREST COVES + GLOWING BLUE OVAL SPEAKERS!) ---
    def door_half_fn(g):
        S, T, H = g
        # Full-height curved charcoal door card meeting window beltline (H = 1.148)
        wall = rbox(g, (-0.24, inner_t, belt_h - 0.35), (0.52, 0.036, 0.36), 0.022)
        # Sculpted upper window-sill shoulder pad
        sill = rbox(g, (-0.24, inner_t - 0.018, belt_h - 0.052), (0.52, 0.042, 0.052), 0.028)
        # Organic padded armrest sweeping gently upward toward dashboard!
        arm_h = belt_h - 0.258 - 0.055 * (S + 0.20)
        arm = rbox([S, T, H - arm_h], (-0.20, inner_t - 0.060, 0.0), (0.39, 0.048, 0.036), 0.024)
        card = smin(smin(wall, sill, 0.022), arm, 0.028)
        # CARVE THE ICONIC IONIQ 5 CONCAVE OVAL DOOR HANDLE DISH DIRECTLY INTO THE DOOR CARD!
        oval_r = np.sqrt(((S + 0.38) / 0.056) ** 2 + ((H - (belt_h - 0.150)) / 0.044) ** 2)
        dish = np.maximum(oval_r - 1.0, (inner_t - 0.046) - T) * 0.045
        # Carve subtle indirect ambient light cove above the armrest
        cove = rbox([S, T, H - (arm_h + 0.048)], (-0.24, inner_t - 0.034, 0.0), (0.36, 0.020, 0.014), 0.008)
        return smax(smax(card, -dish, 0.012), -cove, 0.008)

    me, n = blob(door_half_fn, (-0.80, inner_t - 0.13, fy + 0.04), (0.32, inner_t + 0.05, belt_h + 0.02), 0.009, 6200)
    door_r = finish_uv_blob(me, n, ["mat_leather_charcoal"])
    k.add_object("i5_doors", k.mirrored(door_r), root)

    # Door hardware (mirrored left & right): oval chrome handle bezel, satin pull lever, soft blue ambient strip,
    # pixel-perforated lower inlay bar, window switches, and iconic glowing soft-blue OVAL speaker ring!
    for sg in (-1, 1):
        t_in = sg * (inner_t - 0.036)
        # Oval chrome door handle ring & pull lever inside the carved concave dish
        a = np.linspace(0, 2 * np.pi, 32)
        h_ring = C.lathe([(0.042, -0.004), (0.046, 0.0), (0.042, 0.004), (0.038, 0.0)], 32, "mat_chrome", 0.9)
        co = k.coords(h_ring)
        k.set_coords(h_ring, np.stack([-0.38 + co[:, 0] * 1.25, t_in + co[:, 1], (belt_h - 0.150) + co[:, 2] * 0.92], 1))
        k.add_object(f"i5_handle_ring_{sg}", h_ring, root)
        k.add_object(f"i5_handle_pull_{sg}", C.box((-0.40, sg * (inner_t - 0.042), belt_h - 0.150), (0.012, 0.007, 0.028), "mat_satin_alu", 0.004), root)

        # Indirect soft-blue ambient light strip tucked neatly inside the carved armrest cove
        k.add_object(f"i5_door_amb_{sg}", C.box((-0.24, sg * (inner_t - 0.044), belt_h - 0.208), (0.35, 0.005, 0.005), "mat_ambient_blue", 0.001), root)
        # Signature pixel-perforated satin-gray lower door trim bar
        px_bar = C.box((-0.20, sg * (inner_t - 0.072), belt_h - 0.304), (0.37, 0.010, 0.015), "mat_pixel_trim", 0.004)
        k.add_object(f"i5_pixel_bar_{sg}", apply_box_uvs(px_bar, 2.2), root)
        # Window & mirror switch panel recessed into armrest
        sw_len = 0.10 if sg > 0 else 0.04
        k.add_object(f"i5_win_pod_{sg}", C.box((-0.28, sg * (inner_t - 0.064), belt_h - 0.220), (sw_len, 0.022, 0.005), "mat_bezel_black", 0.003), root)
        for ws in ((-0.21, -0.25, -0.29, -0.33) if sg > 0 else (-0.28,)):
            k.add_object(f"i5_win_btn_{sg}_{ws:.2f}", C.box((ws, sg * (inner_t - 0.064), belt_h - 0.214), (0.011, 0.011, 0.004), "mat_satin_alu", 0.002), root)

        # Iconic glowing soft-blue OVAL speaker ring in lower front door panel!
        spk = C.lathe([(0.068, -0.004), (0.075, 0.0), (0.068, 0.004), (0.062, 0.0)], 36, "mat_ambient_blue", 0.9)
        co = k.coords(spk)
        k.set_coords(spk, np.stack([-0.56 + co[:, 0] * 0.78, sg * (inner_t - 0.036) + co[:, 1], (fy + 0.22) + co[:, 2] * 1.38], 1))
        k.add_object(f"i5_spk_glow_{sg}", spk, root)

    add_overhead_furniture(root, inner_t, belt_h, roof_h, ws_top_s=-0.505, has_sunroof=True, has_rear_ac=False)
    add_stainless_pedals(root, s0, driver_t, fy)
    save_interior("interior-ioniq5")


# ==============================================================================
# 2. HYUNDAI NEIRA EV 2026 — CLASS-A OPENVDB TWO-TONE LUXURY EV SUV COCKPIT
# ==============================================================================
def build_neira():
    reset_scene()
    root = k.add_empty("interior_neira")

    fy = 0.355
    belt_h = 1.152
    roof_h = 1.640
    inner_t = 0.745
    s0 = -0.85
    driver_t = 0.360

    # --- 1. OPENVDB TWO-TONE OBSIDIAN BLACK & WARM CLOUD-WHITE WRAPAROUND DASHBOARD ---
    def dash_fn(g):
        S, T, H = g
        bow = 0.055 * (T / inner_t) ** 2
        Sf = S - bow
        upper = rbox([Sf, T, H], (s0 - 0.14, 0.0, belt_h - 0.066), (0.175, inner_t, 0.060), 0.035)
        mid = rbox([Sf, T, H], (s0 - 0.09, 0.0, belt_h - 0.165), (0.140, inner_t, 0.062), 0.026)
        lower = rbox([Sf, T, H], (s0 - 0.13, 0.0, belt_h - 0.295), (0.120, inner_t - 0.01, 0.100), 0.036)
        body = smin(smin(upper, mid, 0.020), lower, 0.024)
        # Full-width concealed horizontal air-vent channel carved across mid fascia
        vent = rbox([Sf, T, H], (s0 + 0.042, 0.0, belt_h - 0.145), (0.022, inner_t * 0.92, 0.020), 0.007)
        return smax(body, -vent, 0.006)

    split_h1 = belt_h - 0.115
    split_h2 = belt_h - 0.220
    me, n = blob_splits(dash_fn, (s0 - 0.35, -inner_t - 0.03, belt_h - 0.43), (s0 + 0.10, inner_t + 0.03, belt_h + 0.02), 0.009, 9500, (split_h1, split_h2))
    pick_two_tone = lambda p: ((p[:, 2] < split_h1) & (p[:, 2] > split_h2)).astype(int)
    k.add_object("nr_dashboard", finish_uv_blob(me, n, ["mat_leather_charcoal", "mat_leather_cloud"], pick_two_tone), root)

    # Brushed aluminum continuous louver bar + subtle ice-blue ambient cove + BOSE center speaker + glovebox handle
    k.add_object("nr_vent_alu", C.box((s0 + 0.048, 0.0, belt_h - 0.145), (0.005, inner_t * 0.89, 0.004), "mat_satin_alu", 0.001), root)
    k.add_object("nr_dash_amb", C.box((s0 + 0.046, 0.0, belt_h - 0.120), (0.004, inner_t * 0.90, 0.0035), "mat_ambient_ice", 0.001), root)
    k.add_object("nr_hazard", C.box((s0 + 0.052, 0.0, belt_h - 0.145), (0.004, 0.013, 0.010), "mat_hazard_red", 0.002), root)
    k.add_object("nr_bose_center", C.box((s0 - 0.18, 0.0, belt_h - 0.004), (0.055, 0.14, 0.004), "mat_dark_trim", 0.002), root)
    k.add_object("nr_glove_handle", C.box((s0 + 0.002, -0.36, belt_h - 0.245), (0.006, 0.048, 0.009), "mat_satin_alu", 0.003), root)
    k.add_object("nr_front_carpet", C.box((-0.65, 0.0, fy + 0.006), (0.34, inner_t - 0.02, 0.006), "mat_carpet_dark", 0.002), root)

    # --- 2. OPENVDB CURVED PANORAMIC DUAL 12.3" ccNC DISPLAY ---
    scr_s, scr_t, scr_h, scr_tilt = s0 + 0.060, 0.165, belt_h - 0.024, 0.09
    def nr_scr_fn(g):
        S, T, H = g
        ds, dh = S - scr_s - 0.012 * ((T - scr_t) / 0.42) ** 2, H - scr_h
        ct, st = math.cos(scr_tilt), math.sin(scr_tilt)
        return rbox([ds * ct + dh * st, T - scr_t, -ds * st + dh * ct], (0.0, 0.0, 0.0), (0.011, 0.422, 0.083), 0.008)

    me, n = blob(nr_scr_fn, (scr_s - 0.04, scr_t - 0.45, scr_h - 0.11), (scr_s + 0.05, scr_t + 0.45, scr_h + 0.11), 0.006, 3400)
    k.add_object("nr_screen_bezel", finish_uv_blob(me, n, ["mat_bezel_black"]), root)
    k.add_object("nr_dual_screen_uv", uv_quad_sth("nr_dual_screen_uv", (scr_s + 0.0118, scr_t, scr_h), 0.805, 0.144, scr_tilt, "ui_dual_screen", curve_depth=0.012, segs=16), root)

    # --- 3. DUAL-ZONE CLIMATE PANEL + TWIN KNURLED BRUSHED-ALUMINUM DIALS ---
    clim_s, clim_t, clim_h, clim_tilt = s0 + 0.055, 0.0, belt_h - 0.258, 0.24
    k.add_object("nr_climate_box", C.box((clim_s, clim_t, clim_h), (0.016, 0.180, 0.045), "mat_bezel_black", 0.007), root)
    k.add_object("nr_climate_uv", uv_quad_sth("nr_climate_uv", (clim_s + 0.017, clim_t, clim_h), 0.340, 0.078, clim_tilt, "ui_climate_panel"), root)
    for dt in (-0.135, 0.135):
        dial = C.lathe([(0.022, -0.010), (0.022, 0.010), (0.016, 0.012), (0.0001, 0.012)], 28, "mat_satin_alu", 0.5)
        co = k.coords(dial)
        k.set_coords(dial, np.stack([clim_s + 0.022 + co[:, 1], dt + co[:, 0], clim_h + co[:, 2]], 1))
        k.add_object(f"nr_dial_{dt:.2f}", dial, root)

    # --- 4. OPENVDB MODERN EV 3-SPOKE STEERING WHEEL (4 PIXELS + COLUMN SBW + REGEN PADDLES) ---
    dc = np.array([s0 + 0.215, driver_t, belt_h - 0.120])
    sw_a = 0.34
    ax = np.array([math.cos(sw_a), 0.0, math.sin(sw_a)])
    upv = np.array([-math.sin(sw_a), 0.0, math.cos(sw_a)])

    def nr_sw_fn(g):
        d = [g[i] - dc[i] for i in range(3)]
        x = d[0] * ax[0] + d[2] * ax[2]
        y = d[0] * upv[0] + d[2] * upv[2]
        t = d[1]
        r = np.hypot(t, y)
        rim = np.sqrt((r - 0.175) ** 2 + x**2) - 0.0185
        hub = np.maximum(np.hypot(t, y + 0.006) - 0.068, np.abs(x + 0.008) - 0.022)
        hub = smin(hub, rbox([x, t, y], (-0.008, 0.0, -0.006), (0.022, 0.066, 0.066), 0.028), 0.012)
        sp_h = rbox([x, t, y], (-0.006, 0.0, 0.002), (0.012, 0.168, 0.021), 0.009)
        sp_b = rbox([x, t, y], (-0.006, 0.0, -0.095), (0.011, 0.021, 0.082), 0.009)
        col = np.maximum(np.hypot(t, y) - 0.050, np.abs(x + 0.12) - 0.11)
        return np.minimum(smin(smin(rim, sp_h, 0.020), smin(hub, sp_b, 0.020), 0.018), col)

    me, n = blob(nr_sw_fn, dc - (0.28, 0.22, 0.22), dc + (0.08, 0.22, 0.22), 0.006, 7200)
    k.add_object("nr_steering_wheel", finish_uv_blob(me, n, ["mat_leather_wheel"], uv_scale=4.0), root)
    for pt in (-0.024, -0.008, 0.008, 0.024):
        pc = dc + ax * 0.0165 + np.array([0.0, pt, 0.0]) + upv * (-0.006)
        k.add_object(f"nr_sw_px_{pt:.3f}", C.box(tuple(pc), (0.0018, 0.0035, 0.0035), "mat_bezel_white", 0.0005), root)
    for tag, side_t, mat in (("l", -0.106, "ui_sw_left"), ("r", 0.106, "ui_sw_right")):
        pc = dc + ax * 0.011 + np.array([0.0, side_t, 0.0]) + upv * 0.002
        k.add_object(f"nr_pod_{tag}", uv_quad_sth(f"nr_pod_{tag}", tuple(pc), 0.058, 0.040, sw_a, mat), root)
    sbw_c = dc + ax * (-0.048) + np.array([0.0, 0.145, 0.0]) + upv * (-0.058)
    k.add_object("nr_sbw_stalk", C.box(tuple(sbw_c), (0.014, 0.036, 0.015), "mat_chrome", 0.006), root)

    # --- 5. OPENVDB FLOATING TWO-TIER EV BRIDGE CONSOLE WITH CARVED CUPHOLDERS + V2L ---
    def bridge_fn(g):
        S, T, H = g
        deck = rbox(g, (-0.36, 0.0, fy + 0.335), (0.34, 0.095, 0.032), 0.018)
        rear = rbox(g, (-0.04, 0.0, fy + 0.195), (0.19, 0.093, 0.170), 0.028)
        arm = rbox(g, (-0.02, 0.0, fy + 0.390), (0.19, 0.095, 0.048), 0.032)
        body = smin(smin(deck, rear, 0.022), arm, 0.020)
        c1 = np.maximum(np.hypot(S + 0.36, T - 0.039) - 0.035, (fy + 0.305) - H)
        c2 = np.maximum(np.hypot(S + 0.36, T + 0.039) - 0.035, (fy + 0.305) - H)
        return smax(body, -np.minimum(c1, c2), 0.007)

    me, n = blob(bridge_fn, (-0.74, -0.11, fy), (0.20, 0.11, fy + 0.46), 0.007, 5400, fy + 0.355)
    k.add_object("nr_bridge_console", finish_uv_blob(me, n, ["mat_leather_charcoal", "mat_leather_cloud"], lambda p: (p[:, 2] > fy + 0.355).astype(int)), root)
    k.add_object("nr_cup_lip", rounded_ring_sth("nr_cup_lip", (-0.36, 0.0, fy + 0.368), 0.154, 0.116, 0.042, 0.0024, "mat_satin_alu", plane="top"), root)
    k.add_object("nr_qi_mat", C.box((-0.56, 0.0, fy + 0.369), (0.088, 0.068, 0.003), "mat_rubber_mat", 0.002), root)
    k.add_object("nr_v2l_outlet", C.box((-0.24, 0.0, fy + 0.155), (0.012, 0.044, 0.036), "mat_bezel_black", 0.004), root)
    k.add_object("nr_v2l_glow", C.box((-0.253, 0.0, fy + 0.155), (0.002, 0.022, 0.008), "mat_ambient_ice", 0.001), root)

    # --- 6. OPENVDB TWO-TONE DOOR CARDS + BOSE CIRCULAR BRUSHED-METAL SPEAKER GRILLES ---
    def nr_door_fn(g):
        S, T, H = g
        wall = rbox(g, (-0.26, inner_t, belt_h - 0.35), (0.52, 0.036, 0.36), 0.022)
        sill = rbox(g, (-0.26, inner_t - 0.018, belt_h - 0.052), (0.52, 0.042, 0.052), 0.028)
        arm = rbox(g, (-0.22, inner_t - 0.058, belt_h - 0.255), (0.38, 0.046, 0.034), 0.022)
        return smin(smin(wall, sill, 0.022), arm, 0.028)

    me, n = blob(nr_door_fn, (-0.82, inner_t - 0.13, fy + 0.04), (0.30, inner_t + 0.05, belt_h + 0.02), 0.009, 5400, belt_h - 0.115)
    k.add_object("nr_doors", k.mirrored(finish_uv_blob(me, n, ["mat_leather_charcoal", "mat_leather_cloud"], lambda p: (p[:, 2] < belt_h - 0.115).astype(int))), root)

    for sg in (-1, 1):
        k.add_object(f"nr_door_amb_{sg}", C.box((-0.26, sg * (inner_t - 0.034), belt_h - 0.205), (0.36, 0.004, 0.004), "mat_ambient_ice", 0.001), root)
        k.add_object(f"nr_handle_{sg}", C.box((-0.44, sg * (inner_t - 0.044), belt_h - 0.155), (0.062, 0.010, 0.012), "mat_satin_alu", 0.004), root)
        bose = C.lathe([(0.080, -0.004), (0.088, 0.0), (0.080, 0.004), (0.072, 0.0)], 32, "mat_satin_alu", 0.9)
        co = k.coords(bose)
        k.set_coords(bose, np.stack([-0.58 + co[:, 0], sg * (inner_t - 0.036) + co[:, 1], (fy + 0.22) + co[:, 2]], 1))
        k.add_object(f"nr_bose_{sg}", bose, root)

    add_overhead_furniture(root, inner_t, belt_h, roof_h, ws_top_s=-0.501, has_sunroof=True, has_rear_ac=False)
    add_stainless_pedals(root, s0, driver_t, fy)
    save_interior("interior-neira-ev")


# ==============================================================================
# 3. HYUNDAI STARGAZER CARTENZ 2025/2026 — CLASS-A OPENVDB PRIME HSS INTERIOR
# ==============================================================================
def build_stargazer():
    reset_scene()
    root = k.add_empty("interior_stargazer")

    fy = 0.350
    belt_h = 1.170
    roof_h = 1.560
    inner_t = 0.700
    s0 = -0.80
    driver_t = 0.335

    # --- 1. OPENVDB SCULPTED CARTENZ HORIZONTAL DASHBOARD + PASSENGER OPEN STORAGE TRAY ---
    def dash_fn(g):
        S, T, H = g
        bow = 0.050 * (T / inner_t) ** 2
        Sf = S - bow
        upper = rbox([Sf, T, H], (s0 - 0.14, 0.0, belt_h - 0.068), (0.175, inner_t, 0.060), 0.034)
        mid = rbox([Sf, T, H], (s0 - 0.09, 0.0, belt_h - 0.175), (0.140, inner_t, 0.064), 0.025)
        lower = rbox([Sf, T, H], (s0 - 0.13, 0.0, belt_h - 0.305), (0.120, inner_t - 0.01, 0.098), 0.034)
        body = smin(smin(upper, mid, 0.020), lower, 0.024)
        # Carve STARGAZER's signature practical passenger open storage shelf on left!
        tray = rbox([Sf, T, H], (s0 + 0.028, -0.36, belt_h - 0.200), (0.042, 0.175, 0.018), 0.008)
        return smax(body, -tray, 0.007)

    me, n = blob(dash_fn, (s0 - 0.35, -inner_t - 0.03, belt_h - 0.44), (s0 + 0.10, inner_t + 0.03, belt_h + 0.02), 0.009, 9000)
    k.add_object("sg_dashboard", finish_uv_blob(me, n, ["mat_leather_charcoal"]), root)

    # Full-width satin silver Cartenz rib + subtle royal-blue ambient mood strip + center vents + hazard
    k.add_object("sg_silver_rib", C.box((s0 + 0.048, 0.0, belt_h - 0.165), (0.006, inner_t * 0.90, 0.007), "mat_satin_alu", 0.002), root)
    k.add_object("sg_mood_strip", C.box((s0 + 0.050, 0.0, belt_h - 0.182), (0.003, inner_t * 0.88, 0.003), "mat_ambient_blue", 0.001), root)
    k.add_object("sg_center_vents", C.box((s0 + 0.044, -0.02, belt_h - 0.145), (0.012, 0.150, 0.022), "mat_bezel_black", 0.004), root)
    k.add_object("sg_hazard", C.box((s0 + 0.056, -0.02, belt_h - 0.145), (0.003, 0.012, 0.009), "mat_hazard_red", 0.002), root)
    k.add_object("sg_glove_latch", C.box((s0 + 0.002, -0.34, belt_h - 0.265), (0.005, 0.042, 0.009), "mat_satin_alu", 0.003), root)
    k.add_object("sg_front_carpet", C.box((-0.62, 0.0, fy + 0.006), (0.33, inner_t - 0.02, 0.006), "mat_carpet_dark", 0.002), root)

    # --- 2. OPENVDB CONTINUOUS DARK-GLOSS PANORAMIC DUAL DISPLAY ---
    scr_s, scr_t, scr_h, scr_tilt = s0 + 0.062, 0.145, belt_h - 0.036, 0.09
    def sg_scr_fn(g):
        S, T, H = g
        ds, dh = S - scr_s, H - scr_h
        ct, st = math.cos(scr_tilt), math.sin(scr_tilt)
        return rbox([ds * ct + dh * st, T - scr_t, -ds * st + dh * ct], (0.0, 0.0, 0.0), (0.011, 0.396, 0.081), 0.008)

    me, n = blob(sg_scr_fn, (scr_s - 0.04, scr_t - 0.43, scr_h - 0.11), (scr_s + 0.04, scr_t + 0.43, scr_h + 0.11), 0.006, 3200)
    k.add_object("sg_screen_bezel", finish_uv_blob(me, n, ["mat_bezel_black"]), root)
    k.add_object("sg_dual_screen_uv", uv_quad_sth("sg_dual_screen_uv", (scr_s + 0.0118, scr_t, scr_h), 0.758, 0.142, scr_tilt, "ui_dual_screen"), root)

    # Glossy dark climate panel
    clim_s, clim_t, clim_h, clim_tilt = s0 + 0.056, -0.02, belt_h - 0.258, 0.24
    k.add_object("sg_climate_box", C.box((clim_s, clim_t, clim_h), (0.016, 0.160, 0.044), "mat_bezel_black", 0.007), root)
    k.add_object("sg_climate_uv", uv_quad_sth("sg_climate_uv", (clim_s + 0.017, clim_t, clim_h), 0.304, 0.076, clim_tilt, "ui_climate_panel"), root)

    # --- 3. OPENVDB 4-SPOKE HYUNDAI STEERING WHEEL + EXACT RIBBON SLANTED-H EMBLEM + COLUMN SBW ---
    dc = np.array([s0 + 0.205, driver_t, belt_h - 0.132])
    sw_a = 0.34
    ax = np.array([math.cos(sw_a), 0.0, math.sin(sw_a)])
    upv = np.array([-math.sin(sw_a), 0.0, math.cos(sw_a)])

    def sg_sw_fn(g):
        d = [g[i] - dc[i] for i in range(3)]
        x = d[0] * ax[0] + d[2] * ax[2]
        y = d[0] * upv[0] + d[2] * upv[2]
        t = d[1]
        r = np.hypot(t, y)
        rim = np.sqrt((r - 0.170) ** 2 + x**2) - 0.018
        hub = np.maximum(np.hypot(t, y + 0.006) - 0.064, np.abs(x + 0.008) - 0.021)
        sp_h = rbox([x, t, y], (-0.006, 0.0, 0.002), (0.011, 0.162, 0.020), 0.008)
        # Twin angled lower V-spokes flowing smoothly from hub to lower rim
        v1 = rbox([x, t + 0.35 * (y + 0.088) + 0.044, y], (-0.006, 0.0, -0.095), (0.009, 0.012, 0.076), 0.006)
        v2 = rbox([x, t - 0.35 * (y + 0.088) - 0.044, y], (-0.006, 0.0, -0.095), (0.009, 0.012, 0.076), 0.006)
        col = np.maximum(np.hypot(t, y) - 0.048, np.abs(x + 0.11) - 0.10)
        return np.minimum(smin(smin(rim, sp_h, 0.018), smin(hub, np.minimum(v1, v2), 0.016), 0.016), col)

    me, n = blob(sg_sw_fn, dc - (0.26, 0.21, 0.21), dc + (0.08, 0.21, 0.21), 0.006, 7000)
    k.add_object("sg_steering_wheel", finish_uv_blob(me, n, ["mat_leather_wheel"], uv_scale=4.0), root)

    # Exact Hyundai slanted-H chrome emblem on steering wheel hub using common.py's ribbon proportions!
    a_ang = np.linspace(0, 2 * np.pi, 33)
    w_emb, h_emb = 0.046, 0.024
    ring_2d = np.stack([0.47 * w_emb * np.cos(a_ang), 0.44 * h_emb * np.sin(a_ang)], 1)
    k1 = lambda pts: np.array([((x - 32) / 64 * w_emb, (17 - y) / 34 * h_emb) for x, y in pts])
    emb_lines = [ring_2d, k1([(17.5, 26.5), (25.5, 7.5)]), k1([(38.5, 26.5), (46.5, 7.5)]), k1([(20.5, 19.5), (27.5, 17.3), (36.5, 17.0), (43.5, 14.5)])]
    V2, F2 = C.ribbons(emb_lines, w_emb * 0.068, step=0.002)
    emb_c = dc + ax * 0.0165 + upv * (-0.006)
    V3 = emb_c + V2[:, 0:1] * np.array([[0.0, 1.0, 0.0]]) + V2[:, 1:2] * upv[None, :]
    emb_me = k.mesh_from(V3, F2)
    if (k.face_data(emb_me)[1] @ ax).sum() < 0:
        emb_me.flip_normals()
    k.add_object("sg_h_emblem", hard(emb_me, "mat_chrome"), root)

    for tag, side_t, mat in (("l", -0.100, "ui_sw_left"), ("r", 0.100, "ui_sw_right")):
        pc = dc + ax * 0.011 + np.array([0.0, side_t, 0.0]) + upv * 0.002
        k.add_object(f"sg_pod_{tag}", uv_quad_sth(f"sg_pod_{tag}", tuple(pc), 0.055, 0.038, sw_a, mat), root)
    sbw_c = dc + ax * (-0.046) + np.array([0.0, 0.138, 0.0]) + upv * (-0.056)
    k.add_object("sg_sbw_stalk", C.box(tuple(sbw_c), (0.014, 0.034, 0.014), "mat_chrome", 0.006), root)

    # --- 4. OPENVDB SHIFTER-FREE WIDE OPEN CONSOLE WITH CARVED CUPHOLDERS ---
    def sg_console_fn(g):
        S, T, H = g
        base = rbox(g, (-0.24, 0.0, fy + 0.180), (0.39, 0.086, 0.165), 0.028)
        arm = rbox(g, (0.02, 0.0, fy + 0.375), (0.17, 0.086, 0.048), 0.030)
        body = smin(base, arm, 0.020)
        c1 = np.maximum(np.hypot(S + 0.34, T - 0.036) - 0.033, (fy + 0.290) - H)
        c2 = np.maximum(np.hypot(S + 0.34, T + 0.036) - 0.033, (fy + 0.290) - H)
        return smax(body, -np.minimum(c1, c2), 0.007)

    me, n = blob(sg_console_fn, (-0.66, -0.10, fy), (0.24, 0.10, fy + 0.45), 0.007, 4800)
    k.add_object("sg_console", finish_uv_blob(me, n, ["mat_leather_charcoal"]), root)
    k.add_object("sg_cup_lip", rounded_ring_sth("sg_cup_lip", (-0.34, 0.0, fy + 0.348), 0.144, 0.110, 0.038, 0.0022, "mat_satin_alu", plane="top"), root)
    k.add_object("sg_qi_mat", C.box((-0.52, 0.0, fy + 0.349), (0.072, 0.062, 0.003), "mat_rubber_mat", 0.002), root)
    k.add_object("sg_epb_bank", C.box((-0.20, 0.0, fy + 0.350), (0.028, 0.064, 0.004), "mat_satin_alu", 0.002), root)

    # --- 5. OPENVDB SCULPTED DOOR CARDS ---
    def sg_door_fn(g):
        S, T, H = g
        wall = rbox(g, (-0.22, inner_t, belt_h - 0.35), (0.48, 0.034, 0.36), 0.022)
        sill = rbox(g, (-0.22, inner_t - 0.016, belt_h - 0.052), (0.48, 0.038, 0.050), 0.026)
        arm = rbox(g, (-0.18, inner_t - 0.054, belt_h - 0.260), (0.36, 0.044, 0.032), 0.022)
        return smin(smin(wall, sill, 0.022), arm, 0.028)

    me, n = blob(sg_door_fn, (-0.74, inner_t - 0.12, fy + 0.04), (0.28, inner_t + 0.05, belt_h + 0.02), 0.009, 5000)
    k.add_object("sg_doors", k.mirrored(finish_uv_blob(me, n, ["mat_leather_charcoal"])), root)
    for sg in (-1, 1):
        k.add_object(f"sg_door_amb_{sg}", C.box((-0.22, sg * (inner_t - 0.032), belt_h - 0.212), (0.34, 0.0035, 0.0035), "mat_ambient_blue", 0.001), root)
        k.add_object(f"sg_handle_{sg}", C.box((-0.40, sg * (inner_t - 0.042), belt_h - 0.160), (0.058, 0.010, 0.012), "mat_satin_alu", 0.004), root)

    add_overhead_furniture(root, inner_t, belt_h, roof_h, ws_top_s=-0.502, has_sunroof=False, has_rear_ac=True)
    add_stainless_pedals(root, s0, driver_t, fy)
    save_interior("interior-stargazer-cartenz")


if __name__ == "__main__":
    build_ioniq5()
    build_neira()
    build_stargazer()

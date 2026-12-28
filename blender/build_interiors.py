"""Builds 3 showroom-grade, sculpted automotive interior GLBs in Blender 5.3.1 with clean UVs
so Three.js applies crisp 2048x512 Retina Hyundai OS screens, climate panels, brushed aluminum,
and perforated automotive leather PBR textures at runtime (0 embedded GLB images, 100% CSP-safe).

Models generated:
  1. public/models/interior-ioniq5.glb             (Exact match to Hyundai IONIQ 5 RHD Indonesia: charcoal leatherette dash,
                                                    white-bezel floating dual 12.3" screen, curved L-shaped satin aluminum cradle,
                                                    capacitive climate bar + EV Start/Stop, 2-spoke charcoal wheel with satin ring
                                                    & 7-o'clock Drive Mode button, oval chrome door handles, glowing blue oval
                                                    speaker rings, pixel door inlay, Universal Island detached console, striped pedals)
  2. public/models/interior-neira-ev.glb           (Hyundai NEIRA 2026 3-row EV SUV: obsidian black + warm cloud-white two-tone
                                                    luxury dash, seamless curved dual 12.3" ccNC display, brushed silver vent bar,
                                                    twin knurled climate dials, 3-spoke pixel wheel + column SBW + regen paddles,
                                                    floating two-tier EV bridge console + 220V V2L, BOSE circular speaker grilles)
  3. public/models/interior-stargazer-cartenz.glb  (Hyundai STARGAZER Cartenz 2025/2026 Prime HSS: sculpted dark charcoal dash
                                                    with satin-silver rib & subtle blue mood line, integrated panoramic dual display,
                                                    4-spoke wheel with satin V-spokes & column SBW stalk, wide shifter-free storage
                                                    console with Qi pad & EPB/Auto-Hold, roof-mounted rear AC blower pod)

Coordinate system in Blender:
  +X = right side (Indonesian RHD driver side) -> Three.js +X
  +Y = forward (towards windshield/hood)       -> Three.js -Z (export_yup=True)
  +Z = up (towards roof)                       -> Three.js +Y

Anchored to the exact measured millimeter inner envelope of ioniq5.glb, neira-ev.glb, and stargazer-cartenz.glb.
Original car GLBs are NEVER modified.
"""

import math
import os
import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(HERE, "..", "public", "models")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, metallic=0.0, roughness=0.5, emission=None, emission_strength=1.0):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.location = loc
    ob.rotation_euler = rot
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def apply_box_uvs(mesh, scale=2.0):
    """Generates clean world-proportional box-projected UVs so procedural leather/metal bump maps tile seamlessly."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        nx, ny, nz = abs(f.normal.x), abs(f.normal.y), abs(f.normal.z)
        for loop in f.loops:
            co = loop.vert.co
            if nz >= nx and nz >= ny:
                u, v = co.x * scale, co.y * scale
            elif ny >= nx:
                u, v = co.x * scale, co.z * scale
            else:
                u, v = co.y * scale, co.z * scale
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(mesh)
    bm.free()


def add_uv_quad(name, loc, width, height, mat, rot=(0, 0, 0), parent=None, curve_depth=0.0, segs=1):
    """Creates a clean rear-facing (-Y normal, facing driver!) rectangular or curved quad with exact [0..1] UVs.
    Left edge (-X in Blender, left side for driver looking forward toward +Y) maps to U=0, right edge (+X) maps to U=1.
    Bottom (-Z) maps to V=0, top (+Z) maps to V=1.
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    cols = max(1, segs)
    verts_bot = []
    verts_top = []
    for i in range(cols + 1):
        t = i / cols
        x = (t - 0.5) * width
        # Subtle driver-wrapping curve (edges slightly closer to driver in -Y)
        y = -curve_depth * (1.0 - (2.0 * t - 1.0) ** 2) * -1.0 if curve_depth != 0.0 else 0.0
        if curve_depth != 0.0:
            y = -curve_depth * ((2.0 * t - 1.0) ** 2)
        verts_bot.append(bm.verts.new((x, y, -height * 0.5)))
        verts_top.append(bm.verts.new((x, y, height * 0.5)))

    for i in range(cols):
        # Winding order so normal points toward -Y (towards the seated driver!)
        f = bm.faces.new((verts_bot[i], verts_bot[i + 1], verts_top[i + 1], verts_top[i]))
        u0 = i / cols
        u1 = (i + 1) / cols
        uvs = [(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)]
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv
        f.smooth = True

    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new(name, mesh)
    ob.location = loc
    ob.rotation_euler = rot
    ob.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def add_rounded_box(name, loc, size, mat, rot=(0, 0, 0), parent=None, bevel=0.012, segs=4):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    if bevel > 0:
        max_b = min(size[0], size[1], size[2]) * 0.44
        b = min(bevel, max_b)
        if b > 0.0005:
            bpy.context.view_layer.objects.active = ob
            mod = ob.modifiers.new("Bevel", "BEVEL")
            mod.width = b
            mod.segments = segs
            mod.limit_method = "ANGLE"
            mod.angle_limit = 0.5
            bpy.ops.object.convert(target="MESH")
    for p in ob.data.polygons:
        p.use_smooth = True
    apply_box_uvs(ob.data, scale=2.5)
    if parent:
        ob.parent = parent
    return ob


def add_cyl(name, loc, r, depth, mat, rot=(0, 0, 0), parent=None, segs=32, bevel=0.0, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=r, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    if bevel > 0:
        bpy.context.view_layer.objects.active = ob
        mod = ob.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = "ANGLE"
        mod.angle_limit = 0.5
        bpy.ops.object.convert(target="MESH")
    for p in ob.data.polygons:
        p.use_smooth = True
    apply_box_uvs(ob.data, scale=2.5)
    if parent:
        ob.parent = parent
    return ob


def add_torus(name, loc, major_r, minor_r, mat, rot=(0, 0, 0), parent=None, major_segs=48, minor_segs=18, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(
        location=loc,
        rotation=rot,
        major_radius=major_r,
        minor_radius=minor_r,
        major_segments=major_segs,
        minor_segments=minor_segs,
    )
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    apply_box_uvs(ob.data, scale=3.0)
    if parent:
        ob.parent = parent
    return ob


def add_rounded_rect_ring(name, loc, width, height, corner_r, tube_r, mat, rot=(0, 0, 0), parent=None, corner_segs=8, tube_segs=12):
    """Builds a smooth closed rounded-rectangle metallic bezel ring in the local X-Z plane (e.g. IONIQ 5 airbag satin trim or cupholder lip)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    hw = width * 0.5 - corner_r
    hh = height * 0.5 - corner_r
    centers = [
        (hw, hh, 0.0, math.pi * 0.5),
        (-hw, hh, math.pi * 0.5, math.pi),
        (-hw, -hh, math.pi, math.pi * 1.5),
        (hw, -hh, math.pi * 1.5, math.pi * 2.0),
    ]
    path = []
    for cx, cz, a0, a1 in centers:
        for s in range(corner_segs):
            a = a0 + (a1 - a0) * (s / corner_segs)
            path.append((cx + math.cos(a) * corner_r, 0.0, cz + math.sin(a) * corner_r))

    n_pts = len(path)
    rings = []
    for i in range(n_pts):
        p_prev = path[(i - 1) % n_pts]
        p_curr = path[i]
        p_next = path[(i + 1) % n_pts]
        tx = p_next[0] - p_prev[0]
        tz = p_next[2] - p_prev[2]
        tlen = max(1e-6, math.hypot(tx, tz))
        tx /= tlen
        tz /= tlen
        # Outward normal in X-Z plane
        nx, nz = tz, -tx
        ring = []
        for j in range(tube_segs):
            ang = (j / tube_segs) * math.pi * 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            vx = p_curr[0] + nx * tube_r * ca
            vy = tube_r * sa
            vz = p_curr[2] + nz * tube_r * ca
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)

    for i in range(n_pts):
        r0 = rings[i]
        r1 = rings[(i + 1) % n_pts]
        for j in range(tube_segs):
            j1 = (j + 1) % tube_segs
            f = bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
            f.smooth = True

    bm.to_mesh(mesh)
    bm.free()
    apply_box_uvs(mesh, scale=4.0)
    ob = bpy.data.objects.new(name, mesh)
    ob.location = loc
    ob.rotation_euler = rot
    ob.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def build_palette():
    """Authentic dark automotive leatherette, brushed satin aluminum, off-white bezels, and named UV slots
    that Three.js enriches at runtime with Retina CanvasTexture UIs and leather micro-grain normal/roughness maps.
    """
    return {
        # Leatherette & soft-touch cabin materials (runtime-textured with micro-grain leather bump/roughness)
        "leather_charcoal": make_mat("mat_leather_charcoal", (0.048, 0.052, 0.058, 1.0), metallic=0.02, roughness=0.58),
        "leather_dark_mid": make_mat("mat_leather_dark_mid", (0.085, 0.090, 0.098, 1.0), metallic=0.02, roughness=0.60),
        "leather_cloud": make_mat("mat_leather_cloud", (0.78, 0.76, 0.73, 1.0), metallic=0.02, roughness=0.64),
        "leather_wheel": make_mat("mat_leather_wheel", (0.042, 0.045, 0.050, 1.0), metallic=0.03, roughness=0.48),
        # Metals & bezels
        "bezel_white": make_mat("mat_bezel_white", (0.86, 0.855, 0.835, 1.0), metallic=0.04, roughness=0.28),
        "bezel_black": make_mat("mat_bezel_black", (0.018, 0.020, 0.025, 1.0), metallic=0.14, roughness=0.12),
        "satin_alu": make_mat("mat_satin_alu", (0.64, 0.67, 0.70, 1.0), metallic=0.86, roughness=0.26),
        "chrome": make_mat("mat_chrome", (0.84, 0.86, 0.89, 1.0), metallic=0.96, roughness=0.12),
        "dark_trim": make_mat("mat_dark_trim", (0.030, 0.033, 0.038, 1.0), metallic=0.06, roughness=0.44),
        "rubber_mat": make_mat("mat_rubber_mat", (0.026, 0.028, 0.032, 1.0), metallic=0.0, roughness=0.84),
        "carpet_dark": make_mat("mat_carpet_dark", (0.022, 0.024, 0.027, 1.0), metallic=0.0, roughness=0.95),
        "a_pillar_light": make_mat("mat_a_pillar_light", (0.76, 0.76, 0.75, 1.0), metallic=0.0, roughness=0.86),
        "mirror_glass": make_mat("mat_mirror_glass", (0.48, 0.52, 0.56, 1.0), metallic=0.94, roughness=0.05),
        # Subtle refined ambient lighting (NOT harsh cartoon cyan blocks!)
        "ambient_blue": make_mat(
            "mat_ambient_blue",
            (0.18, 0.48, 0.88, 1.0),
            metallic=0.0,
            roughness=0.25,
            emission=(0.20, 0.52, 0.96, 1.0),
            emission_strength=1.55,
        ),
        "ambient_ice": make_mat(
            "mat_ambient_ice",
            (0.16, 0.68, 0.88, 1.0),
            metallic=0.0,
            roughness=0.25,
            emission=(0.18, 0.70, 0.92, 1.0),
            emission_strength=1.25,
        ),
        "hazard_red": make_mat(
            "mat_hazard_red",
            (0.72, 0.08, 0.08, 1.0),
            metallic=0.0,
            roughness=0.25,
            emission=(0.85, 0.12, 0.10, 1.0),
            emission_strength=1.2,
        ),
        # Named UV Texture Slots populated at runtime by InteriorTextures.ts
        "ui_dual_screen": make_mat("ui_dual_screen", (0.90, 0.92, 0.94, 1.0), metallic=0.05, roughness=0.14),
        "ui_climate_panel": make_mat("ui_climate_panel", (0.04, 0.05, 0.06, 1.0), metallic=0.10, roughness=0.18),
        "ui_sw_left": make_mat("ui_sw_left", (0.03, 0.03, 0.04, 1.0), metallic=0.08, roughness=0.22),
        "ui_sw_right": make_mat("ui_sw_right", (0.03, 0.03, 0.04, 1.0), metallic=0.08, roughness=0.22),
        "pixel_trim": make_mat("mat_pixel_trim", (0.26, 0.28, 0.31, 1.0), metallic=0.35, roughness=0.45),
        "pedal_metal": make_mat("mat_pedal_metal", (0.68, 0.71, 0.75, 1.0), metallic=0.88, roughness=0.28),
    }


def add_overhead_and_pillars(parent, inner_x, belt_z, roof_z, ws_bot_y, ws_top_y, m, has_sunroof=True, has_rear_ac=False):
    """Adds clean light-gray interior A-pillars tracing the exact windshield rake, rearview mirror, dome console,
    sun visors, and optional panoramic roof frame or STARGAZER roof-mounted rear AC blower pod.
    Grouped under `overhead_cutaway_hide` so X-Ray top-down mode hides overhead elements cleanly.
    """
    overhead = make_empty("overhead_cutaway_hide", parent=parent)

    # Frameless auto-dimming rearview mirror positioned cleanly below top windshield header
    mir_y = ws_top_y + 0.14
    mir_z = roof_z - 0.14
    add_cyl("mirror_stem", (0.0, mir_y + 0.04, mir_z + 0.052), 0.009, 0.095, m["dark_trim"], rot=(-0.45, 0, 0), parent=overhead, segs=16)
    add_rounded_box("mirror_housing", (0.0, mir_y, mir_z), (0.235, 0.022, 0.058), m["bezel_black"], parent=overhead, bevel=0.008, segs=3)
    add_rounded_box("mirror_glass", (0.0, mir_y - 0.0115, mir_z), (0.224, 0.003, 0.050), m["mirror_glass"], parent=overhead, bevel=0.001, segs=1)

    # Overhead Bluelink SOS & LED Map Lamp Console
    add_rounded_box("overhead_console", (0.0, mir_y - 0.10, roof_z - 0.028), (0.19, 0.22, 0.030), m["a_pillar_light"], parent=overhead, bevel=0.008, segs=3)
    add_rounded_box("map_lamp_l", (-0.048, mir_y - 0.10, roof_z - 0.044), (0.042, 0.052, 0.004), m["bezel_white"], parent=overhead, bevel=0.001, segs=1)
    add_rounded_box("map_lamp_r", (0.048, mir_y - 0.10, roof_z - 0.044), (0.042, 0.052, 0.004), m["bezel_white"], parent=overhead, bevel=0.001, segs=1)

    # Folded Sun Visors matching windshield rake
    for side in (-1.0, 1.0):
        add_rounded_box(
            f"sun_visor_{side}",
            (side * (inner_x * 0.48), mir_y - 0.02, roof_z - 0.042),
            (0.36, 0.145, 0.018),
            m["a_pillar_light"],
            rot=(-0.18, 0, 0),
            parent=overhead,
            bevel=0.006,
            segs=3,
        )

    # Note: the car GLB `body` already provides the real structural A-pillars framing the windshield & side mirrors,
    # so we keep the windshield corner 100% unobstructed and only add interior B-pillar trim behind Row 1.
    for side in (-1.0, 1.0):
        bp_h = (roof_z - 0.05) - (belt_z - 0.35)
        add_rounded_box(
            f"b_pillar_{side}",
            (side * (inner_x - 0.04), -0.22, (belt_z - 0.35) + bp_h * 0.5),
            (0.048, 0.095, bp_h),
            m["a_pillar_light"],
            parent=overhead,
            bevel=0.012,
            segs=3,
        )

    if has_sunroof:
        for side in (-1.0, 1.0):
            add_rounded_box(
                f"roof_rail_{side}",
                (side * (inner_x * 0.62), -0.24, roof_z - 0.022),
                (0.05, 1.12, 0.022),
                m["dark_trim"],
                parent=overhead,
                bevel=0.004,
                segs=2,
            )
        add_rounded_box("roof_cross_f", (0.0, 0.30, roof_z - 0.022), (inner_x * 1.24, 0.055, 0.022), m["dark_trim"], parent=overhead, bevel=0.004, segs=2)
        add_rounded_box("roof_cross_r", (0.0, -0.78, roof_z - 0.022), (inner_x * 1.24, 0.055, 0.022), m["dark_trim"], parent=overhead, bevel=0.004, segs=2)

    if has_rear_ac:
        # Roof-mounted rear AC blower pod (STARGAZER Cartenz signature visible from Row 2 & Row 3 POV!)
        add_rounded_box("rear_ac_pod", (0.0, -0.24, roof_z - 0.044), (0.46, 0.24, 0.058), m["a_pillar_light"], parent=overhead, bevel=0.016, segs=3)
        for vx in (-0.14, 0.0, 0.14):
            add_rounded_box(f"rear_ac_vent_{vx:.2f}", (vx, -0.36, roof_z - 0.050), (0.092, 0.02, 0.030), m["dark_trim"], parent=overhead, bevel=0.004, segs=2)


def add_stainless_pedals(parent, driver_x, dash_y, floor_z, m):
    """Adds realistic brushed stainless steel pedals with black rubber grip stripes + vertical dead-pedal footrest."""
    # Dead pedal footrest (left side of driver footwell)
    add_rounded_box("dead_pedal", (driver_x - 0.18, dash_y + 0.04, floor_z + 0.14), (0.072, 0.018, 0.21), m["rubber_mat"], rot=(-0.48, 0, 0), parent=parent, bevel=0.005, segs=2)
    # Wide Brake pedal (stainless steel plate + UV stripe material)
    add_rounded_box("pedal_brake", (driver_x - 0.04, dash_y + 0.02, floor_z + 0.15), (0.102, 0.016, 0.068), m["pedal_metal"], rot=(-0.44, 0, 0), parent=parent, bevel=0.005, segs=2)
    # Organ-style Accelerator pedal (right side)
    add_rounded_box("pedal_accel", (driver_x + 0.095, dash_y + 0.06, floor_z + 0.14), (0.054, 0.016, 0.155), m["pedal_metal"], rot=(-0.50, 0, 0), parent=parent, bevel=0.005, segs=2)


def export_glb(filename):
    os.makedirs(MODELS, exist_ok=True)
    out_path = os.path.join(MODELS, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_texcoords=True,  # CRITICAL: keep UVs so runtime Retina CanvasTextures & leather bump maps render cleanly!
        export_normals=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_materials="EXPORT",
        export_apply=True,
        export_skins=False,
        export_morph=False,
    )
    print(f"Built {out_path} ({os.path.getsize(out_path) // 1024} KB)")


# ==============================================================================
# 1. HYUNDAI IONIQ 5 (EXACT MATCH TO REAL REFERENCE PHOTO IMG_0705.jpeg!)
# ==============================================================================
def build_ioniq5_interior():
    """Anchored to ioniq5.glb measured inner envelope:
      floor_z = 0.310, window beltline Z = 1.156, roof_z = 1.535,
      windshield bottom Y = 1.049 (Z=1.156) to top Y = 0.505 (Z=1.455),
      row1_base X[±0.095..±0.625] -> driver_x = 0.360, console max width = 0.185 m,
      inner door wall |X| = 0.745 m.
    """
    reset_scene()
    m = build_palette()
    root = make_empty("interior_ioniq5_root")

    inner_x = 0.745
    floor_z = 0.310
    belt_z = 1.148
    roof_z = 1.535
    dash_y = 0.80  # Front face of dash near knees/climate stack; upper cowl sweeps cleanly to windshield Y=1.045
    driver_x = 0.360

    # --- 1. SCULPTED CHARCOAL LEATHERETTE DASHBOARD MEETING THE EXACT WINDSHIELD SILL (Z = 1.148) ---
    # Deep upper anti-glare dashboard cowl sweeping cleanly to the windshield glass (Y=0.76..1.05, top Z=1.135)
    add_rounded_box("i5_dash_cowl", (0.0, dash_y + 0.11, belt_z - 0.065), (inner_x * 1.98, 0.34, 0.11), m["leather_charcoal"], parent=root, bevel=0.032, segs=4)
    # Full-width sculpted charcoal mid-dashboard slab (with recessed horizontal air-vent channel on passenger side)
    add_rounded_box("i5_dash_mid_upper", (0.0, dash_y + 0.02, belt_z - 0.155), (inner_x * 1.96, 0.28, 0.10), m["leather_dark_mid"], parent=root, bevel=0.022, segs=4)
    # Lower sculpted charcoal glovebox & knee bolster (recessed cleanly underneath vent strip)
    add_rounded_box("i5_dash_lower", (0.0, dash_y + 0.05, belt_z - 0.285), (inner_x * 1.92, 0.24, 0.19), m["leather_charcoal"], parent=root, bevel=0.020, segs=4)
    # Recessed glovebox door panel + dark horizontal latch pocket on left passenger side
    add_rounded_box("i5_glovebox_door", (-0.39, dash_y - 0.072, belt_z - 0.285), (0.48, 0.016, 0.16), m["leather_dark_mid"], parent=root, bevel=0.007, segs=3)
    add_rounded_box("i5_glovebox_latch", (-0.28, dash_y - 0.082, belt_z - 0.235), (0.072, 0.010, 0.020), m["dark_trim"], parent=root, bevel=0.004, segs=2)

    # Passenger-side horizontal ribbed air-vent channel (exact signature from IMG_0705.jpeg!)
    add_rounded_box("i5_pass_vent_recess", (-0.43, dash_y - 0.112, belt_z - 0.162), (0.56, 0.024, 0.056), m["bezel_black"], parent=root, bevel=0.006, segs=2)
    for k in range(4):
        vz = (belt_z - 0.180) + k * 0.012
        add_rounded_box(f"i5_pass_vent_rib_{k}", (-0.43, dash_y - 0.123, vz), (0.54, 0.006, 0.004), m["satin_alu"], parent=root, bevel=0.001, segs=1)
    # Small chrome slider tab inside left passenger vent
    add_rounded_box("i5_pass_vent_tab", (-0.58, dash_y - 0.126, belt_z - 0.162), (0.024, 0.012, 0.018), m["chrome"], parent=root, bevel=0.003, segs=2)

    # Clean plush dark carpeted floor mat across the front footwell (hides any under-chassis seams)
    add_rounded_box("i5_front_carpet", (0.0, 0.62, floor_z + 0.008), (inner_x * 1.88, 0.68, 0.014), m["carpet_dark"], parent=root, bevel=0.003, segs=1)

    # --- 2. ICONIC FLOATING OFF-WHITE BEZEL DUAL 12.3" PANORAMIC DISPLAY (EXACTLY LIKE IMG_0705.jpeg!) ---
    # Right half (Driver Cluster) lands dead-center behind the RHD steering wheel (+0.36); left half aligns over center vents!
    scr_x = 0.185
    scr_y = dash_y - 0.075
    scr_z = belt_z - 0.036
    scr_grp = make_empty("i5_dual_screen_grp", loc=(scr_x, scr_y, scr_z), rot=(-0.09, 0, 0), parent=root)
    # Sleek rounded off-white floating outer housing (0.86 m wide x 0.166 m tall, crisp rounded edges!)
    add_rounded_box("i5_white_housing", (0.0, 0.0, 0.0), (0.86, 0.022, 0.166), m["bezel_white"], parent=scr_grp, bevel=0.010, segs=4)
    # Crisp 2048x512 Retina UV-mapped IONIQ 5 white-theme OS display (dual 12.3" unified glass)
    add_uv_quad("i5_dual_screen_uv", (-0.032, -0.0118, 0.0), 0.76, 0.144, m["ui_dual_screen"], parent=scr_grp)
    # Signature magnetic accessory pad on far right of the white bezel
    add_rounded_box("i5_magnetic_pad", (0.388, -0.010, 0.0), (0.062, 0.005, 0.138), m["a_pillar_light"], parent=scr_grp, bevel=0.003, segs=2)

    # --- 3. UNDER-SCREEN CENTER VENT BAR + CURVED L-SHAPED SATIN ALUMINUM CRADLE + CAPACITIVE CLIMATE STACK ---
    # Thin gloss-black center air vent bar with red hazard triangle button
    add_rounded_box("i5_center_vents", (-0.015, dash_y - 0.112, belt_z - 0.155), (0.37, 0.026, 0.044), m["bezel_black"], parent=root, bevel=0.005, segs=2)
    add_rounded_box("i5_hazard_btn", (-0.015, dash_y - 0.126, belt_z - 0.155), (0.026, 0.006, 0.020), m["hazard_red"], parent=root, bevel=0.002, segs=1)
    for vx in (-0.11, 0.08):
        add_rounded_box(f"i5_cvent_tab_{vx:.2f}", (vx, dash_y - 0.126, belt_z - 0.155), (0.022, 0.010, 0.014), m["chrome"], parent=root, bevel=0.002, segs=1)

    # Iconic curved satin aluminum L-cradle shelf wrapping under center vents and framing the capacitive climate bar!
    add_rounded_box("i5_alu_cradle_h", (-0.005, dash_y - 0.125, belt_z - 0.215), (0.41, 0.052, 0.024), m["satin_alu"], rot=(-0.18, 0, 0), parent=root, bevel=0.008, segs=3)
    add_rounded_box("i5_alu_cradle_v", (-0.205, dash_y - 0.118, belt_z - 0.180), (0.016, 0.046, 0.095), m["satin_alu"], rot=(0, 0.12, 0), parent=root, bevel=0.005, segs=3)

    # Gloss-black capacitive dual-zone climate + media control panel (UV-mapped with real 18.0° / 23.0° / EV START/STOP UI!)
    clim_grp = make_empty("i5_climate_grp", loc=(-0.005, dash_y - 0.132, belt_z - 0.268), rot=(-0.24, 0, 0), parent=root)
    add_rounded_box("i5_climate_housing", (0.0, 0.0, 0.0), (0.39, 0.034, 0.094), m["bezel_black"], parent=clim_grp, bevel=0.008, segs=3)
    add_uv_quad("i5_climate_uv", (0.0, -0.0178, 0.0), 0.376, 0.082, m["ui_climate_panel"], parent=clim_grp)
    # Brushed chrome lower edge trim lip under climate panel (just like IMG_0705.jpeg!)
    add_rounded_box("i5_climate_lip", (0.0, -0.014, -0.047), (0.385, 0.012, 0.007), m["satin_alu"], parent=clim_grp, bevel=0.002, segs=2)

    # Open flat E-GMP floor lower USB/12V center cubby pod (sits cleanly on carpet below climate stack)
    add_rounded_box("i5_lower_usb_pod", (0.0, dash_y - 0.06, floor_z + 0.155), (0.145, 0.14, 0.25), m["leather_charcoal"], parent=root, bevel=0.024, segs=3)
    add_rounded_box("i5_lower_usb_recess", (0.0, dash_y - 0.128, floor_z + 0.145), (0.105, 0.032, 0.18), m["bezel_black"], parent=root, bevel=0.012, segs=3)
    add_cyl("i5_12v_cap", (-0.025, dash_y - 0.135, floor_z + 0.22), 0.012, 0.008, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=root, segs=18)

    # --- 4. ICONIC IONIQ 5 TWO-SPOKE CHARCOAL LEATHER STEERING WHEEL (EXACT MATCH TO IMG_0705.jpeg!) ---
    sw_y = dash_y - 0.215  # ~0.585 m (perfect ergonomic distance in front of driver seat cushion Y=0.446!)
    sw_z = belt_z - 0.130  # ~1.018 m (top rim ~1.19 m, driver looks cleanly through top half at the 12.3" cluster!)
    sw_grp = make_empty("i5_steering_wheel", loc=(driver_x, sw_y, sw_z), rot=(-0.34, 0, 0), parent=root)
    # Steering column shroud
    add_cyl("i5_col_shroud", (0.0, 0.12, 0.0), 0.056, 0.22, m["leather_charcoal"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24)
    # Sculpted charcoal perforated leather rim (high-res 48x18 torus!)
    add_torus("i5_wheel_rim", (0.0, 0.0, 0.0), 0.174, 0.0185, m["leather_wheel"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=48, minor_segs=18)
    # Subtle ergonomic thumb bolsters at 10 & 2 o'clock
    for side in (-1.0, 1.0):
        add_rounded_box(f"i5_thumb_{side}", (side * 0.148, 0.0, 0.088), (0.024, 0.036, 0.044), m["leather_wheel"], rot=(0, side * 0.45, 0), parent=sw_grp, bevel=0.010, segs=3)
    # Iconic large rounded-squircle black leather airbag center pad + crisp thin satin-silver perimeter ring!
    add_rounded_box("i5_airbag_pad", (0.0, -0.010, -0.010), (0.148, 0.042, 0.132), m["leather_wheel"], parent=sw_grp, bevel=0.036, segs=4)
    add_rounded_rect_ring("i5_airbag_satin_ring", (0.0, -0.027, -0.010), 0.142, 0.126, 0.042, 0.0032, m["satin_alu"], parent=sw_grp)
    # Subtle 4 recessed Morse-code pixel dots across airbag center (no garish cyan neon!)
    for px in (-0.024, -0.008, 0.008, 0.024):
        add_rounded_box(f"i5_px_{px:.3f}", (px, -0.0318, -0.004), (0.006, 0.002, 0.006), m["satin_alu"], parent=sw_grp, bevel=0.001, segs=1)
    # ONLY 2 horizontal sculpted charcoal spokes with gloss-black UV-mapped switch pods
    add_rounded_box("i5_spoke_l", (-0.114, 0.004, 0.004), (0.112, 0.024, 0.046), m["leather_charcoal"], parent=sw_grp, bevel=0.010, segs=3)
    add_rounded_box("i5_spoke_r", (0.114, 0.004, 0.004), (0.112, 0.024, 0.046), m["leather_charcoal"], parent=sw_grp, bevel=0.010, segs=3)
    add_rounded_box("i5_pod_l_bg", (-0.106, -0.010, 0.004), (0.068, 0.012, 0.052), m["bezel_black"], parent=sw_grp, bevel=0.005, segs=2)
    add_rounded_box("i5_pod_r_bg", (0.106, -0.010, 0.004), (0.068, 0.012, 0.052), m["bezel_black"], parent=sw_grp, bevel=0.005, segs=2)
    add_uv_quad("i5_pod_l_uv", (-0.106, -0.0168, 0.004), 0.062, 0.046, m["ui_sw_left"], parent=sw_grp)
    add_uv_quad("i5_pod_r_uv", (0.106, -0.0168, 0.004), 0.062, 0.046, m["ui_sw_right"], parent=sw_grp)
    # Iconic 7-o'clock circular satin-rimmed DRIVE MODE satellite button on lower-left arm!
    add_rounded_box("i5_dm_arm", (-0.072, -0.002, -0.045), (0.028, 0.016, 0.055), m["dark_trim"], rot=(0, 0.42, 0), parent=sw_grp, bevel=0.005, segs=2)
    add_cyl("i5_dm_ring", (-0.095, -0.014, -0.068), 0.023, 0.014, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24)
    add_cyl("i5_dm_btn", (-0.095, -0.018, -0.068), 0.019, 0.012, m["bezel_black"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24)
    # Column-mounted Shift-by-Wire twist stalk at 4-o'clock (with chrome twist cap!) + metal regen paddles
    add_cyl("i5_sbw_arm", (0.105, 0.052, -0.058), 0.014, 0.11, m["dark_trim"], rot=(0, math.pi / 2, -0.28), parent=sw_grp, segs=18)
    add_cyl("i5_sbw_knob", (0.155, 0.042, -0.068), 0.019, 0.034, m["chrome"], rot=(0, math.pi / 2, -0.28), parent=sw_grp, segs=20, bevel=0.004)
    add_rounded_box("i5_paddle_l", (-0.118, 0.044, 0.012), (0.038, 0.010, 0.056), m["satin_alu"], parent=sw_grp, bevel=0.003, segs=2)
    add_rounded_box("i5_paddle_r", (0.118, 0.044, 0.012), (0.038, 0.010, 0.056), m["satin_alu"], parent=sw_grp, bevel=0.003, segs=2)

    # --- 5. ICONIC DETACHED "UNIVERSAL ISLAND" SLIDING CONSOLE (Width = 0.184 m -> ZERO seat clipping!) ---
    # Positioned cleanly between row1_base_l (-0.095) and row1_base_r (+0.095), detached from dash!
    add_rounded_box("i5_island_body", (0.0, 0.06, floor_z + 0.185), (0.184, 0.62, 0.31), m["leather_charcoal"], parent=root, bevel=0.026, segs=4)
    # Front twin recessed cupholder deck with crisp thin satin-chrome perimeter ring (exact match to IMG_0705.jpeg!)
    add_rounded_box("i5_cup_deck", (0.0, 0.30, floor_z + 0.345), (0.176, 0.18, 0.036), m["leather_dark_mid"], parent=root, bevel=0.014, segs=3)
    add_rounded_rect_ring("i5_cup_chrome_lip", (0.0, 0.30, floor_z + 0.365), 0.152, 0.140, 0.045, 0.0028, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=root)
    for cx in (-0.038, 0.038):
        add_cyl(f"i5_cup_well_{cx:.3f}", (cx, 0.30, floor_z + 0.354), 0.035, 0.026, m["bezel_black"], parent=root, segs=24)
    # Plush sculpted charcoal leather center armrest lid
    add_rounded_box("i5_island_armrest", (0.0, -0.02, floor_z + 0.375), (0.182, 0.42, 0.095), m["leather_wheel"], parent=root, bevel=0.032, segs=4)

    # --- 6. SCULPTED CHARCOAL DOOR CARDS (OVAL CHROME HANDLES, GLOWING BLUE OVAL SPEAKER RINGS & PIXEL INLAY!) ---
    for side in (-1.0, 1.0):
        dx = side * (inner_x - 0.025)
        # Upper soft-touch charcoal window-sill bolster meeting the exact window beltline (belt_z = 1.148)
        add_rounded_box(f"i5_door_sill_{side}", (dx, 0.24, belt_z - 0.055), (0.075, 1.02, 0.105), m["leather_charcoal"], parent=root, bevel=0.024, segs=4)
        # Main recessed charcoal mid door panel
        add_rounded_box(f"i5_door_mid_{side}", (dx + side * 0.012, 0.24, belt_z - 0.34), (0.048, 1.00, 0.50), m["leather_dark_mid"], parent=root, bevel=0.012, segs=3)
        # Sculpted charcoal padded armrest sweeping gracefully forward
        add_rounded_box(f"i5_door_armrest_{side}", (dx - side * 0.044, 0.20, belt_z - 0.255), (0.095, 0.78, 0.072), m["leather_wheel"], rot=(0.06, 0, 0), parent=root, bevel=0.024, segs=4)
        # Indirect soft-blue ambient light strip tucked cleanly in the cove above the armrest!
        add_rounded_box(f"i5_door_amb_{side}", (dx - side * 0.016, 0.24, belt_z - 0.208), (0.008, 0.72, 0.008), m["ambient_blue"], rot=(0.06, 0, 0), parent=root, bevel=0.002, segs=1)
        # Signature pixel-perforated satin-gray decorative trim bar running along lower edge of armrest!
        add_rounded_box(f"i5_door_pixel_bar_{side}", (dx - side * 0.052, 0.20, belt_z - 0.302), (0.024, 0.76, 0.032), m["pixel_trim"], rot=(0.06, 0, 0), parent=root, bevel=0.006, segs=2)
        # ICONIC IONIQ 5 RECESSED OVAL CHROME DOOR PULL HANDLE (exact shape from IMG_0705.jpeg!)
        add_cyl(f"i5_handle_dish_{side}", (dx - side * 0.016, 0.38, belt_z - 0.152), 0.048, 0.020, m["bezel_black"], rot=(0, math.pi / 2, 0), parent=root, segs=28, scale=(1.0, 1.25, 1.0))
        add_torus(f"i5_handle_oval_{side}", (dx - side * 0.024, 0.38, belt_z - 0.152), 0.044, 0.007, m["chrome"], rot=(0, math.pi / 2, 0), parent=root, major_segs=32, minor_segs=12, scale=(1.0, 1.22, 1.0))
        add_rounded_box(f"i5_handle_pull_{side}", (dx - side * 0.030, 0.40, belt_z - 0.152), (0.016, 0.026, 0.058), m["satin_alu"], parent=root, bevel=0.005, segs=2)
        # Window & mirror switch panel recessed into armrest (4 silver switches on driver right side, 1 on passenger)
        sw_len = 0.21 if side > 0 else 0.08
        add_rounded_box(f"i5_win_pod_{side}", (dx - side * 0.048, 0.28, belt_z - 0.216), (0.048, sw_len, 0.012), m["bezel_black"], rot=(0.06, 0, 0), parent=root, bevel=0.004, segs=2)
        sw_offsets = (0.21, 0.25, 0.29, 0.33) if side > 0 else (0.28,)
        for wy in sw_offsets:
            add_rounded_box(f"i5_win_btn_{side}_{wy:.2f}", (dx - side * 0.048, wy, belt_z - 0.207), (0.022, 0.024, 0.010), m["satin_alu"], rot=(0.06, 0, 0), parent=root, bevel=0.002, segs=1)
        # ICONIC GLOWING SOFT-BLUE OVAL SPEAKER RING in lower front door panel (exact match to IMG_0705.jpeg!)
        add_cyl(f"i5_spk_mesh_{side}", (dx - side * 0.014, 0.56, floor_z + 0.22), 0.075, 0.016, m["bezel_black"], rot=(0, math.pi / 2, 0), parent=root, segs=28, scale=(1.0, 0.78, 1.38))
        add_torus(f"i5_spk_glow_{side}", (dx - side * 0.024, 0.56, floor_z + 0.22), 0.074, 0.0058, m["ambient_blue"], rot=(0, math.pi / 2, 0), parent=root, major_segs=36, minor_segs=10, scale=(1.0, 0.78, 1.38))

    add_overhead_and_pillars(root, inner_x, belt_z, roof_z, ws_bot_y=1.045, ws_top_y=0.505, m=m, has_sunroof=True, has_rear_ac=False)
    add_stainless_pedals(root, driver_x, dash_y, floor_z, m)
    export_glb("interior-ioniq5.glb")


# ==============================================================================
# 2. HYUNDAI NEIRA EV 2026 (3-ROW FAMILY EV SUV LUXURY COCKPIT)
# ==============================================================================
def build_neira_interior():
    """Anchored to neira-ev.glb measured inner envelope:
      floor_z = 0.350, window beltline Z = 1.159, roof_z = 1.640,
      windshield bottom Y = 1.127 (Z=1.159) to top Y = 0.501 (Z=1.587),
      row1_base X[±0.100..±0.620] -> driver_x = 0.360, console max width = 0.192 m,
      inner door wall |X| = 0.745 m.
    """
    reset_scene()
    m = build_palette()
    root = make_empty("interior_neira_root")

    inner_x = 0.745
    floor_z = 0.350
    belt_z = 1.152
    roof_z = 1.640
    dash_y = 0.85
    driver_x = 0.360

    # --- 1. TWO-TONE OBSIDIAN BLACK & WARM CLOUD-WHITE LUXURY SUV DASHBOARD ---
    add_rounded_box("nr_dash_cowl", (0.0, dash_y + 0.12, belt_z - 0.060), (inner_x * 1.98, 0.36, 0.11), m["leather_charcoal"], parent=root, bevel=0.032, segs=4)
    # Warm cloud-white stitched mid-dash fascia band (signature NEIRA EV luxury contrast!)
    add_rounded_box("nr_dash_mid_cloud", (0.0, dash_y + 0.02, belt_z - 0.165), (inner_x * 1.94, 0.28, 0.12), m["leather_cloud"], parent=root, bevel=0.022, segs=4)
    add_rounded_box("nr_dash_lower", (0.0, dash_y + 0.05, belt_z - 0.295), (inner_x * 1.90, 0.24, 0.18), m["leather_charcoal"], parent=root, bevel=0.020, segs=4)
    # BOSE center dashboard speaker grille flush on upper cowl
    add_rounded_box("nr_dash_bose_center", (0.0, dash_y + 0.18, belt_z - 0.002), (0.28, 0.11, 0.008), m["dark_trim"], parent=root, bevel=0.003, segs=2)
    # Slim full-width concealed horizontal air-vent ribbon with brushed aluminum louver bar & subtle ice-blue ambient cove
    add_rounded_box("nr_vent_ribbon", (0.0, dash_y - 0.120, belt_z - 0.145), (inner_x * 1.84, 0.022, 0.042), m["bezel_black"], parent=root, bevel=0.005, segs=2)
    add_rounded_box("nr_vent_alu_bar", (0.0, dash_y - 0.132, belt_z - 0.145), (inner_x * 1.80, 0.008, 0.007), m["satin_alu"], parent=root, bevel=0.002, segs=1)
    add_rounded_box("nr_dash_amb_line", (0.0, dash_y - 0.126, belt_z - 0.118), (inner_x * 1.82, 0.007, 0.006), m["ambient_ice"], parent=root, bevel=0.001, segs=1)
    # Glovebox seam & satin handle on left passenger side
    add_rounded_box("nr_glove_handle", (-0.36, dash_y - 0.122, belt_z - 0.245), (0.095, 0.012, 0.018), m["satin_alu"], parent=root, bevel=0.004, segs=2)

    add_rounded_box("nr_front_carpet", (0.0, 0.65, floor_z + 0.008), (inner_x * 1.88, 0.68, 0.014), m["carpet_dark"], parent=root, bevel=0.003, segs=1)

    # --- 2. SEAMLESS CURVED PANORAMIC DUAL 12.3" ccNC DARK-GLASS DISPLAY ---
    scr_grp = make_empty("nr_dual_screen_grp", loc=(0.165, dash_y - 0.065, belt_z - 0.026), rot=(-0.09, 0, 0), parent=root)
    add_rounded_box("nr_screen_bezel", (0.0, 0.0, 0.0), (0.84, 0.022, 0.166), m["bezel_black"], parent=scr_grp, bevel=0.009, segs=4)
    # Subtle brushed aluminum slim lower bezel accent
    add_rounded_box("nr_screen_trim", (0.0, -0.008, -0.082), (0.83, 0.010, 0.006), m["satin_alu"], parent=scr_grp, bevel=0.002, segs=2)
    # High-res curved UV-mapped Retina Hyundai ccNC dark-mode UI (Jakarta navigation + 460 km EV cluster)
    add_uv_quad("nr_dual_screen_uv", (0.0, -0.012, 0.0), 0.805, 0.144, m["ui_dual_screen"], parent=scr_grp, curve_depth=0.012, segs=16)

    # --- 3. DEDICATED DUAL-ZONE CLIMATE PANEL + TWIN KNURLED BRUSHED-ALUMINUM TEMP DIALS ---
    clim_grp = make_empty("nr_climate_grp", loc=(0.0, dash_y - 0.130, belt_z - 0.255), rot=(-0.26, 0, 0), parent=root)
    add_rounded_box("nr_climate_body", (0.0, 0.0, 0.0), (0.36, 0.036, 0.092), m["bezel_black"], parent=clim_grp, bevel=0.008, segs=3)
    add_uv_quad("nr_climate_uv", (0.0, -0.0188, 0.0), 0.34, 0.078, m["ui_climate_panel"], parent=clim_grp)
    for tx in (-0.135, 0.135):
        add_cyl(f"nr_dial_{tx:.2f}", (tx, -0.024, 0.0), 0.022, 0.020, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=clim_grp, segs=24, bevel=0.003)
        add_cyl(f"nr_dial_cap_{tx:.2f}", (tx, -0.033, 0.0), 0.016, 0.004, m["bezel_black"], rot=(math.pi / 2, 0, 0), parent=clim_grp, segs=20)
    add_rounded_box("nr_hazard_btn", (0.0, dash_y - 0.134, belt_z - 0.145), (0.026, 0.008, 0.020), m["hazard_red"], parent=root, bevel=0.002, segs=1)

    # --- 4. MODERN HYUNDAI EV 3-SPOKE STEERING WHEEL (4 MORSE-CODE PIXELS + COLUMN SBW + REGEN PADDLES) ---
    sw_grp = make_empty("nr_steering_wheel", loc=(driver_x, dash_y - 0.215, belt_z - 0.118), rot=(-0.34, 0, 0), parent=root)
    add_cyl("nr_col_shroud", (0.0, 0.12, 0.0), 0.056, 0.22, m["leather_charcoal"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24)
    add_torus("nr_wheel_rim", (0.0, 0.0, 0.0), 0.176, 0.019, m["leather_wheel"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=48, minor_segs=18)
    # Sculpted rounded leather center airbag hub + 4 subtle illuminated Morse-code H pixel dots
    add_cyl("nr_airbag_hub", (0.0, -0.010, -0.006), 0.068, 0.042, m["leather_wheel"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=32, bevel=0.014)
    add_torus("nr_hub_ring", (0.0, -0.028, -0.006), 0.060, 0.0025, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=32, minor_segs=8)
    for px in (-0.024, -0.008, 0.008, 0.024):
        add_rounded_box(f"nr_px_{px:.3f}", (px, -0.032, -0.006), (0.007, 0.002, 0.007), m["bezel_white"], parent=sw_grp, bevel=0.001, segs=1)
    # 3 Spokes (2 dark horizontal + satin silver sculpted lower spoke)
    add_rounded_box("nr_sp_l", (-0.114, 0.004, 0.002), (0.112, 0.022, 0.044), m["leather_charcoal"], parent=sw_grp, bevel=0.009, segs=3)
    add_rounded_box("nr_sp_r", (0.114, 0.004, 0.002), (0.112, 0.022, 0.044), m["leather_charcoal"], parent=sw_grp, bevel=0.009, segs=3)
    add_rounded_box("nr_sp_b", (0.0, 0.002, -0.105), (0.042, 0.020, 0.128), m["satin_alu"], parent=sw_grp, bevel=0.008, segs=3)
    add_rounded_box("nr_pod_l_bg", (-0.105, -0.009, 0.002), (0.064, 0.012, 0.048), m["bezel_black"], parent=sw_grp, bevel=0.005, segs=2)
    add_rounded_box("nr_pod_r_bg", (0.105, -0.009, 0.002), (0.064, 0.012, 0.048), m["bezel_black"], parent=sw_grp, bevel=0.005, segs=2)
    add_uv_quad("nr_pod_l_uv", (-0.105, -0.0158, 0.002), 0.058, 0.042, m["ui_sw_left"], parent=sw_grp)
    add_uv_quad("nr_pod_r_uv", (0.105, -0.0158, 0.002), 0.058, 0.042, m["ui_sw_right"], parent=sw_grp)
    # Column Twist SBW Stalk + Metal Regen Paddles
    add_cyl("nr_sbw_arm", (0.105, 0.052, -0.056), 0.014, 0.11, m["dark_trim"], rot=(0, math.pi / 2, -0.28), parent=sw_grp, segs=18)
    add_cyl("nr_sbw_cap", (0.155, 0.042, -0.066), 0.019, 0.032, m["chrome"], rot=(0, math.pi / 2, -0.28), parent=sw_grp, segs=20, bevel=0.004)
    add_rounded_box("nr_pad_l", (-0.118, 0.044, 0.012), (0.038, 0.010, 0.056), m["satin_alu"], parent=sw_grp, bevel=0.003, segs=2)
    add_rounded_box("nr_pad_r", (0.118, 0.044, 0.012), (0.038, 0.010, 0.056), m["satin_alu"], parent=sw_grp, bevel=0.003, segs=2)

    # --- 5. FLOATING TWO-TIER EV BRIDGE CENTER CONSOLE (Width = 0.190 m -> ZERO seat clipping!) ---
    add_rounded_box("nr_bridge_deck", (0.0, 0.36, floor_z + 0.33), (0.190, 0.68, 0.065), m["leather_charcoal"], parent=root, bevel=0.018, segs=4)
    add_rounded_box("nr_console_rear", (0.0, 0.04, floor_z + 0.19), (0.186, 0.38, 0.34), m["leather_dark_mid"], parent=root, bevel=0.020, segs=3)
    add_rounded_box("nr_armrest", (0.0, 0.02, floor_z + 0.39), (0.190, 0.38, 0.095), m["leather_cloud"], parent=root, bevel=0.028, segs=4)
    # Wireless Qi charging mat + twin chrome-rimmed cupholders + indoor 220V V2L socket on lower open deck
    add_rounded_box("nr_qi_pad", (0.0, 0.56, floor_z + 0.366), (0.135, 0.175, 0.008), m["rubber_mat"], parent=root, bevel=0.003, segs=2)
    add_rounded_rect_ring("nr_cup_rim", (0.0, 0.36, floor_z + 0.366), 0.154, 0.120, 0.042, 0.0025, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=root)
    for cx in (-0.039, 0.039):
        add_cyl(f"nr_cup_{cx:.3f}", (cx, 0.36, floor_z + 0.358), 0.035, 0.022, m["bezel_black"], parent=root, segs=24)
    add_rounded_box("nr_v2l_box", (0.0, 0.24, floor_z + 0.15), (0.088, 0.022, 0.072), m["bezel_black"], parent=root, bevel=0.005, segs=2)
    add_rounded_box("nr_v2l_ring", (0.0, 0.252, floor_z + 0.15), (0.046, 0.004, 0.016), m["ambient_ice"], parent=root, bevel=0.001, segs=1)

    # --- 6. TWO-TONE SCULPTED DOOR CARDS + BOSE CIRCULAR BRUSHED-METAL SPEAKER GRILLES ---
    for side in (-1.0, 1.0):
        dx = side * (inner_x - 0.025)
        add_rounded_box(f"nr_door_sill_{side}", (dx, 0.26, belt_z - 0.055), (0.075, 1.02, 0.105), m["leather_charcoal"], parent=root, bevel=0.024, segs=4)
        add_rounded_box(f"nr_door_mid_{side}", (dx + side * 0.012, 0.26, belt_z - 0.34), (0.048, 1.00, 0.50), m["leather_cloud"], parent=root, bevel=0.012, segs=3)
        add_rounded_box(f"nr_door_armrest_{side}", (dx - side * 0.044, 0.22, belt_z - 0.255), (0.092, 0.76, 0.068), m["leather_charcoal"], rot=(0.05, 0, 0), parent=root, bevel=0.022, segs=4)
        add_rounded_box(f"nr_door_amb_{side}", (dx - side * 0.018, 0.26, belt_z - 0.205), (0.007, 0.72, 0.007), m["ambient_ice"], rot=(0.05, 0, 0), parent=root, bevel=0.001, segs=1)
        add_rounded_box(f"nr_handle_{side}", (dx - side * 0.036, 0.44, belt_z - 0.155), (0.020, 0.125, 0.024), m["satin_alu"], parent=root, bevel=0.006, segs=3)
        add_rounded_box(f"nr_win_pod_{side}", (dx - side * 0.046, 0.30, belt_z - 0.218), (0.046, 0.18 if side > 0 else 0.075, 0.012), m["bezel_black"], rot=(0.05, 0, 0), parent=root, bevel=0.004, segs=2)
        # Circular BOSE brushed-metal speaker grille
        add_cyl(f"nr_bose_{side}", (dx - side * 0.014, 0.58, floor_z + 0.22), 0.088, 0.016, m["dark_trim"], rot=(0, math.pi / 2, 0), parent=root, segs=30)
        add_torus(f"nr_bose_ring_{side}", (dx - side * 0.023, 0.58, floor_z + 0.22), 0.086, 0.005, m["satin_alu"], rot=(0, math.pi / 2, 0), parent=root, major_segs=32, minor_segs=10)

    add_overhead_and_pillars(root, inner_x, belt_z, roof_z, ws_bot_y=1.120, ws_top_y=0.505, m=m, has_sunroof=True, has_rear_ac=False)
    add_stainless_pedals(root, driver_x, dash_y, floor_z, m)
    export_glb("interior-neira-ev.glb")


# ==============================================================================
# 3. HYUNDAI STARGAZER CARTENZ 2025/2026 (PRIME HSS FACELIFT INTERIOR)
# ==============================================================================
def build_stargazer_cartenz_interior():
    """Anchored to stargazer-cartenz.glb measured inner envelope:
      floor_z = 0.345, window beltline Z = 1.182, roof_z = 1.560,
      windshield bottom Y = 1.102 (Z=1.228) to top Y = 0.502 (Z=1.489),
      row1_base X[±0.090..±0.580] -> driver_x = 0.335, console max width = 0.172 m,
      inner door wall |X| = 0.700 m.
    """
    reset_scene()
    m = build_palette()
    root = make_empty("interior_stargazer_root")

    inner_x = 0.700
    floor_z = 0.345
    belt_z = 1.170
    roof_z = 1.560
    dash_y = 0.80
    driver_x = 0.335

    # --- 1. SLEEK HORIZONTAL CARTENZ DARK LEATHERETTE DASHBOARD + SATIN SILVER RIB ---
    add_rounded_box("sg_dash_cowl", (0.0, dash_y + 0.12, belt_z - 0.065), (inner_x * 1.98, 0.36, 0.11), m["leather_charcoal"], parent=root, bevel=0.030, segs=4)
    add_rounded_box("sg_dash_mid", (0.0, dash_y + 0.02, belt_z - 0.175), (inner_x * 1.94, 0.28, 0.13), m["leather_dark_mid"], parent=root, bevel=0.020, segs=4)
    add_rounded_box("sg_dash_lower", (0.0, dash_y + 0.05, belt_z - 0.305), (inner_x * 1.90, 0.24, 0.18), m["leather_charcoal"], parent=root, bevel=0.018, segs=4)
    # Full-width satin silver Cartenz accent rib + subtle refined royal-blue ambient mood strip underneath
    add_rounded_box("sg_silver_rib", (0.0, dash_y - 0.122, belt_z - 0.165), (inner_x * 1.84, 0.014, 0.016), m["satin_alu"], parent=root, bevel=0.004, segs=2)
    add_rounded_box("sg_mood_strip", (0.0, dash_y - 0.124, belt_z - 0.182), (inner_x * 1.80, 0.006, 0.006), m["ambient_blue"], parent=root, bevel=0.001, segs=1)
    # Passenger side practical open dash storage tray (signature STARGAZER 30+ storage!) + glovebox
    add_rounded_box("sg_pass_tray", (-0.36, dash_y - 0.088, belt_z - 0.195), (0.34, 0.08, 0.036), m["bezel_black"], parent=root, bevel=0.008, segs=2)
    add_rounded_box("sg_glove_latch", (-0.34, dash_y - 0.122, belt_z - 0.265), (0.085, 0.010, 0.018), m["satin_alu"], parent=root, bevel=0.003, segs=2)

    add_rounded_box("sg_front_carpet", (0.0, 0.62, floor_z + 0.008), (inner_x * 1.88, 0.66, 0.014), m["carpet_dark"], parent=root, bevel=0.003, segs=1)

    # --- 2. CONTINUOUS DARK-GLOSS PANORAMIC DUAL DISPLAY (BUILT-IN NAVIGATION + DIGITAL CLUSTER) ---
    scr_grp = make_empty("sg_dual_screen_grp", loc=(0.145, dash_y - 0.068, belt_z - 0.036), rot=(-0.09, 0, 0), parent=root)
    add_rounded_box("sg_screen_bezel", (0.0, 0.0, 0.0), (0.79, 0.022, 0.162), m["bezel_black"], parent=scr_grp, bevel=0.009, segs=4)
    add_rounded_box("sg_screen_accent", (0.0, -0.008, -0.080), (0.78, 0.010, 0.006), m["satin_alu"], parent=scr_grp, bevel=0.002, segs=2)
    add_uv_quad("sg_dual_screen_uv", (0.0, -0.012, 0.0), 0.758, 0.142, m["ui_dual_screen"], parent=scr_grp)

    # Center twin air vents + red hazard button + glossy dark climate control panel
    add_rounded_box("sg_center_vents", (-0.02, dash_y - 0.120, belt_z - 0.145), (0.30, 0.024, 0.044), m["bezel_black"], parent=root, bevel=0.005, segs=2)
    add_rounded_box("sg_hazard", (-0.02, dash_y - 0.133, belt_z - 0.145), (0.024, 0.006, 0.018), m["hazard_red"], parent=root, bevel=0.002, segs=1)
    clim_grp = make_empty("sg_climate_grp", loc=(-0.02, dash_y - 0.128, belt_z - 0.258), rot=(-0.25, 0, 0), parent=root)
    add_rounded_box("sg_climate_box", (0.0, 0.0, 0.0), (0.32, 0.034, 0.088), m["bezel_black"], parent=clim_grp, bevel=0.008, segs=3)
    add_uv_quad("sg_climate_uv", (0.0, -0.0178, 0.0), 0.304, 0.076, m["ui_climate_panel"], parent=clim_grp)

    # --- 3. LEATHER-WRAPPED 4-SPOKE HYUNDAI STEERING WHEEL + CARTENZ COLUMN SHIFT-BY-WIRE STALK ---
    sw_grp = make_empty("sg_steering_wheel", loc=(driver_x, dash_y - 0.205, belt_z - 0.132), rot=(-0.34, 0, 0), parent=root)
    add_cyl("sg_col_shroud", (0.0, 0.11, 0.0), 0.052, 0.20, m["leather_charcoal"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24)
    add_torus("sg_wheel_rim", (0.0, 0.0, 0.0), 0.170, 0.0185, m["leather_wheel"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=48, minor_segs=18)
    # Sculpted leather center airbag pad with crisp stylized Hyundai H chrome emblem inside oval
    add_cyl("sg_airbag_hub", (0.0, -0.010, -0.006), 0.064, 0.040, m["leather_wheel"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=32, bevel=0.014)
    add_torus("sg_h_oval", (0.0, -0.031, -0.006), 0.021, 0.0025, m["chrome"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=28, minor_segs=8, scale=(1.38, 1.0, 0.74))
    add_rounded_box("sg_h_left", (-0.010, -0.0315, -0.006), (0.0042, 0.003, 0.022), m["chrome"], rot=(0, -0.28, 0), parent=sw_grp, bevel=0.001, segs=1)
    add_rounded_box("sg_h_right", (0.010, -0.0315, -0.006), (0.0042, 0.003, 0.022), m["chrome"], rot=(0, -0.28, 0), parent=sw_grp, bevel=0.001, segs=1)
    add_rounded_box("sg_h_cross", (0.0, -0.0315, -0.006), (0.021, 0.003, 0.004), m["chrome"], rot=(0, 0.36, 0), parent=sw_grp, bevel=0.001, segs=1)
    # 4-spoke sporty layout (2 dark horizontal spokes + twin satin-silver lower V-spokes)
    add_rounded_box("sg_sp_l", (-0.108, 0.004, 0.002), (0.108, 0.022, 0.042), m["leather_charcoal"], parent=sw_grp, bevel=0.008, segs=3)
    add_rounded_box("sg_sp_r", (0.108, 0.004, 0.002), (0.108, 0.022, 0.042), m["leather_charcoal"], parent=sw_grp, bevel=0.008, segs=3)
    add_rounded_box("sg_sp_bl", (-0.046, 0.002, -0.098), (0.022, 0.018, 0.122), m["satin_alu"], rot=(0, -0.34, 0), parent=sw_grp, bevel=0.006, segs=3)
    add_rounded_box("sg_sp_br", (0.046, 0.002, -0.098), (0.022, 0.018, 0.122), m["satin_alu"], rot=(0, 0.34, 0), parent=sw_grp, bevel=0.006, segs=3)
    add_rounded_box("sg_pod_l_bg", (-0.100, -0.009, 0.002), (0.062, 0.012, 0.046), m["bezel_black"], parent=sw_grp, bevel=0.005, segs=2)
    add_rounded_box("sg_pod_r_bg", (0.100, -0.009, 0.002), (0.062, 0.012, 0.046), m["bezel_black"], parent=sw_grp, bevel=0.005, segs=2)
    add_uv_quad("sg_pod_l_uv", (-0.100, -0.0158, 0.002), 0.056, 0.040, m["ui_sw_left"], parent=sw_grp)
    add_uv_quad("sg_pod_r_uv", (0.100, -0.0158, 0.002), 0.056, 0.040, m["ui_sw_right"], parent=sw_grp)
    # Cartenz NEW column-mounted Shift-by-Wire stalk behind wheel!
    add_cyl("sg_sbw_arm", (0.100, 0.050, -0.054), 0.014, 0.105, m["dark_trim"], rot=(0, math.pi / 2, -0.28), parent=sw_grp, segs=18)
    add_cyl("sg_sbw_cap", (0.148, 0.040, -0.064), 0.018, 0.030, m["chrome"], rot=(0, math.pi / 2, -0.28), parent=sw_grp, segs=20, bevel=0.004)

    # --- 4. SHIFTER-FREE WIDE OPEN STORAGE CENTER CONSOLE (Width = 0.172 m -> ZERO seat clipping!) ---
    add_rounded_box("sg_console_body", (0.0, 0.24, floor_z + 0.18), (0.172, 0.78, 0.32), m["leather_charcoal"], parent=root, bevel=0.022, segs=4)
    add_rounded_box("sg_console_deck", (0.0, 0.36, floor_z + 0.344), (0.168, 0.46, 0.024), m["bezel_black"], parent=root, bevel=0.008, segs=3)
    add_rounded_box("sg_armrest", (0.0, -0.02, floor_z + 0.385), (0.172, 0.34, 0.095), m["leather_wheel"], parent=root, bevel=0.028, segs=4)
    add_rounded_box("sg_qi_pad", (0.0, 0.52, floor_z + 0.358), (0.125, 0.145, 0.008), m["rubber_mat"], parent=root, bevel=0.003, segs=2)
    add_rounded_rect_ring("sg_cup_rim", (0.0, 0.34, floor_z + 0.358), 0.144, 0.112, 0.038, 0.0024, m["satin_alu"], rot=(math.pi / 2, 0, 0), parent=root)
    for cx in (-0.036, 0.036):
        add_cyl(f"sg_cup_{cx:.3f}", (cx, 0.34, floor_z + 0.350), 0.033, 0.020, m["bezel_black"], parent=root, segs=22)
    # Brushed EPB / Auto-Hold / Drive Mode toggle bank
    add_rounded_box("sg_epb_bank", (0.0, 0.20, floor_z + 0.358), (0.128, 0.056, 0.010), m["satin_alu"], parent=root, bevel=0.003, segs=2)

    # --- 5. SCULPTED CHARCOAL DOOR CARDS ---
    for side in (-1.0, 1.0):
        dx = side * (inner_x - 0.025)
        add_rounded_box(f"sg_door_sill_{side}", (dx, 0.22, belt_z - 0.055), (0.070, 0.96, 0.105), m["leather_charcoal"], parent=root, bevel=0.022, segs=4)
        add_rounded_box(f"sg_door_mid_{side}", (dx + side * 0.012, 0.22, belt_z - 0.34), (0.044, 0.94, 0.50), m["leather_dark_mid"], parent=root, bevel=0.012, segs=3)
        add_rounded_box(f"sg_door_armrest_{side}", (dx - side * 0.042, 0.18, belt_z - 0.260), (0.088, 0.72, 0.066), m["leather_wheel"], rot=(0.05, 0, 0), parent=root, bevel=0.022, segs=4)
        add_rounded_box(f"sg_door_amb_{side}", (dx - side * 0.018, 0.22, belt_z - 0.212), (0.007, 0.68, 0.006), m["ambient_blue"], rot=(0.05, 0, 0), parent=root, bevel=0.001, segs=1)
        add_rounded_box(f"sg_handle_{side}", (dx - side * 0.034, 0.40, belt_z - 0.160), (0.020, 0.12, 0.024), m["satin_alu"], parent=root, bevel=0.006, segs=3)
        add_rounded_box(f"sg_win_pod_{side}", (dx - side * 0.044, 0.26, belt_z - 0.224), (0.044, 0.17 if side > 0 else 0.072, 0.012), m["bezel_black"], rot=(0.05, 0, 0), parent=root, bevel=0.004, segs=2)
        add_cyl(f"sg_spk_{side}", (dx - side * 0.014, 0.54, floor_z + 0.21), 0.082, 0.016, m["dark_trim"], rot=(0, math.pi / 2, 0), parent=root, segs=28)
        add_torus(f"sg_spk_ring_{side}", (dx - side * 0.022, 0.54, floor_z + 0.21), 0.080, 0.0045, m["satin_alu"], rot=(0, math.pi / 2, 0), parent=root, major_segs=28, minor_segs=8)

    add_overhead_and_pillars(root, inner_x, belt_z, roof_z, ws_bot_y=1.095, ws_top_y=0.505, m=m, has_sunroof=False, has_rear_ac=True)
    add_stainless_pedals(root, driver_x, dash_y, floor_z, m)
    export_glb("interior-stargazer-cartenz.glb")


if __name__ == "__main__":
    build_ioniq5_interior()
    build_neira_interior()
    build_stargazer_cartenz_interior()

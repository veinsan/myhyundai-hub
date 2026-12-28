"""Builds realistic supplementary Blender GLB assets for myHyundai Hub:
1. public/models/occupant-seated.glb   (anatomical sculpted seated family figure, zero override of car GLBs)
2. public/models/powertrain-chassis.glb (3D cutaway EV / Hybrid / ICE rolling powertrain chassis)

Coordinate system in Blender: +X right, +Y forward (maps to -Z in glTF/Three.js with export_yup=True), +Z up (maps to +Y).
Plain binary GLB without Draco/Meshopt or embedded textures so strict CSP connect-src 'self' stays green.
"""

import math
import os
import bpy
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(HERE, "..", "public", "models")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, metallic=0.0, roughness=0.5, emission=None):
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
            bsdf.inputs["Emission Strength"].default_value = 1.2
    return mat


def link_obj(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def make_empty(name, loc=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.location = loc
    return link_obj(ob, parent)


def smooth_mesh(obj, subsurf_levels=0, bevel_width=0.0):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel_width > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel_width
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.angle_limit = 0.55
    if subsurf_levels > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf_levels
        mod.render_levels = subsurf_levels
    bpy.ops.object.convert(target="MESH")
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.select_set(False)
    return obj


def add_ellipsoid(name, loc, scale, mat, rot=(0, 0, 0), parent=None, segs=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1.0, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    if parent:
        ob.parent = parent
    return ob


def add_limb_tube(name, p0, p1, r0, r1, mat, parent=None, segs=18):
    """Creates a smooth tapered anatomical limb segment with rounded joint caps between p0 and p1."""
    v0 = Vector(p0)
    v1 = Vector(p1)
    diff = v1 - v0
    length = diff.length
    mid = (v0 + v1) * 0.5
    bm = bmesh.new()

    # Build tapered cylinder along local Z from -length/2 to +length/2 with rounded end caps
    rings = [
        (-length * 0.5 - r0 * 0.65, 0.002),
        (-length * 0.5 - r0 * 0.35, r0 * 0.72),
        (-length * 0.5, r0),
        (-length * 0.18, r0 * 0.96 + r1 * 0.04),
        (length * 0.18, r0 * 0.15 + r1 * 0.85),
        (length * 0.5, r1),
        (length * 0.5 + r1 * 0.35, r1 * 0.72),
        (length * 0.5 + r1 * 0.65, 0.002),
    ]
    ring_verts = []
    for z, rad in rings:
        row = []
        for i in range(segs):
            ang = (i / segs) * math.tau
            row.append(bm.verts.new((math.cos(ang) * rad, math.sin(ang) * rad, z)))
        ring_verts.append(row)

    for r_idx in range(len(ring_verts) - 1):
        r_a = ring_verts[r_idx]
        r_b = ring_verts[r_idx + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r_a[i], r_a[ni], r_b[ni], r_b[i]))

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = mid
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    return link_obj(ob, parent)


def add_box(name, loc, size, mat, rot=(0, 0, 0), parent=None, bevel=0.012):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    smooth_mesh(ob, subsurf_levels=0, bevel_width=bevel)
    if parent:
        ob.parent = parent
    return ob


def add_cylinder(name, loc, radius, depth, mat, rot=(0, 0, 0), parent=None, segs=24, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    if bevel > 0:
        smooth_mesh(ob, subsurf_levels=0, bevel_width=bevel)
    else:
        for p in ob.data.polygons:
            p.use_smooth = True
    if parent:
        ob.parent = parent
    return ob


def join_children_by_group(group_name, objects, parent=None):
    """Joins a list of mesh objects into a single clean named Blender mesh node."""
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.parent = None
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = group_name
    if parent:
        joined.parent = parent
    joined.select_set(False)
    return joined


def build_occupant_glb():
    """
    Sculpts a smooth anatomical seated adult occupant (~1.72 m reference height)
    with seat cushion contact at Z=0 (Three.js Y=0), facing +Y in Blender (-Z in Three.js).
    Nodes exported:
      occ_legs, occ_torso, occ_arms_driver, occ_arms_passenger, occ_head, occ_hair, occ_hijab
    Materials exported:
      skin, shirt, pants, hair, shoes, hijab
    """
    reset_scene()
    m_skin = make_mat("skin", (0.83, 0.64, 0.52, 1.0), metallic=0.0, roughness=0.52)
    m_shirt = make_mat("shirt", (0.14, 0.24, 0.38, 1.0), metallic=0.0, roughness=0.76)
    m_pants = make_mat("pants", (0.18, 0.20, 0.24, 1.0), metallic=0.0, roughness=0.82)
    m_hair = make_mat("hair", (0.09, 0.08, 0.08, 1.0), metallic=0.0, roughness=0.72)
    m_shoes = make_mat("shoes", (0.12, 0.13, 0.15, 1.0), metallic=0.05, roughness=0.58)
    m_hijab = make_mat("hijab", (0.82, 0.78, 0.74, 1.0), metallic=0.0, roughness=0.74)

    root = make_empty("occupant_root")

    # --- 1. Pelvis, Thighs, Calves & Sculpted Shoes (facing +Y in Blender -> -Z in Three.js) ---
    leg_parts = []
    # Contoured seated pelvis / hips
    leg_parts.append(add_ellipsoid("pelvis", (0.0, -0.02, 0.085), (0.175, 0.135, 0.092), m_pants))
    for side in (-1.0, 1.0):
        x_hip = side * 0.092
        x_knee = side * 0.102
        # Thigh resting naturally on cushion forward toward +Y
        leg_parts.append(add_limb_tube(f"thigh_{side}", (x_hip, 0.02, 0.088), (x_knee, 0.39, 0.115), 0.074, 0.058, m_pants))
        # Calf descending naturally into footwell
        leg_parts.append(add_limb_tube(f"calf_{side}", (x_knee, 0.39, 0.105), (x_knee, 0.45, -0.27), 0.055, 0.040, m_pants))
        # Ankle & Sculpted Sneaker
        leg_parts.append(add_ellipsoid(f"shoe_body_{side}", (x_knee, 0.50, -0.31), (0.052, 0.118, 0.042), m_shoes))
        leg_parts.append(add_box(f"shoe_sole_{side}", (x_knee, 0.50, -0.342), (0.095, 0.22, 0.022), m_shoes, bevel=0.008))
    join_children_by_group("occ_legs", leg_parts, root)

    # --- 2. Sculpted Anatomical Torso (subtle backrest recline toward -Y) ---
    torso_parts = []
    # Lower abdomen / lumbar
    torso_parts.append(add_ellipsoid("abdomen", (0.0, -0.055, 0.23), (0.148, 0.105, 0.135), m_shirt, rot=(0.14, 0, 0)))
    # Ribcage & upper chest
    torso_parts.append(add_ellipsoid("chest", (0.0, -0.085, 0.405), (0.178, 0.118, 0.155), m_shirt, rot=(0.12, 0, 0)))
    # Sloped trapezius & shoulder yoke
    torso_parts.append(add_limb_tube("shoulders", (-0.175, -0.095, 0.495), (0.175, -0.095, 0.495), 0.068, 0.068, m_shirt))
    # Shirt collar ring
    torso_parts.append(add_cylinder("collar", (0.0, -0.088, 0.55), 0.068, 0.042, m_shirt, rot=(0.12, 0, 0)))
    join_children_by_group("occ_torso", torso_parts, root)

    # --- 3. Driver Arms (reaching naturally forward to steering wheel rim!) ---
    drv_arms = []
    for side in (-1.0, 1.0):
        sh = (side * 0.20, -0.09, 0.49)
        elb = (side * 0.23, 0.08, 0.31)
        wri = (side * 0.145, 0.35, 0.38)
        drv_arms.append(add_limb_tube(f"drv_uarm_{side}", sh, elb, 0.052, 0.044, m_shirt))
        drv_arms.append(add_limb_tube(f"drv_farm_{side}", elb, wri, 0.040, 0.031, m_skin))
        drv_arms.append(add_ellipsoid(f"drv_hand_{side}", (side * 0.135, 0.385, 0.39), (0.036, 0.048, 0.028), m_skin))
    join_children_by_group("occ_arms_driver", drv_arms, root)

    # --- 4. Passenger Arms (relaxed along sides with hands resting on lap) ---
    pax_arms = []
    for side in (-1.0, 1.0):
        sh = (side * 0.20, -0.09, 0.49)
        elb = (side * 0.22, -0.04, 0.27)
        wri = (side * 0.10, 0.17, 0.175)
        pax_arms.append(add_limb_tube(f"pax_uarm_{side}", sh, elb, 0.052, 0.044, m_shirt))
        pax_arms.append(add_limb_tube(f"pax_farm_{side}", elb, wri, 0.040, 0.030, m_skin))
        pax_arms.append(add_ellipsoid(f"pax_hand_{side}", (side * 0.08, 0.20, 0.17), (0.036, 0.046, 0.024), m_skin))
    join_children_by_group("occ_arms_passenger", pax_arms, root)

    # --- 5. Sculpted Head & Neck (separate node so POV camera hides ONLY the active viewer's head!) ---
    head_parts = []
    # Neck
    head_parts.append(add_limb_tube("neck", (0.0, -0.085, 0.54), (0.0, -0.068, 0.63), 0.050, 0.046, m_skin))
    # Cranium
    head_parts.append(add_ellipsoid("cranium", (0.0, -0.065, 0.715), (0.086, 0.102, 0.108), m_skin))
    # Subtle jawline & chin contour
    head_parts.append(add_ellipsoid("jaw", (0.0, -0.035, 0.655), (0.066, 0.072, 0.065), m_skin))
    # Subtle sculpted nose bridge
    head_parts.append(add_ellipsoid("nose", (0.0, 0.038, 0.702), (0.015, 0.024, 0.026), m_skin, rot=(-0.22, 0, 0)))
    # Ears
    for side in (-1.0, 1.0):
        head_parts.append(add_ellipsoid(f"ear_{side}", (side * 0.086, -0.072, 0.705), (0.014, 0.022, 0.032), m_skin))
    join_children_by_group("occ_head", head_parts, root)

    # --- 6. Sculpted Hair Cap (separate node toggleable with hijab) ---
    hair_parts = []
    hair_parts.append(add_ellipsoid("hair_top", (0.0, -0.078, 0.742), (0.091, 0.107, 0.096), m_hair))
    hair_parts.append(add_ellipsoid("hair_back", (0.0, -0.108, 0.695), (0.085, 0.076, 0.084), m_hair))
    join_children_by_group("occ_hair", hair_parts, root)

    # --- 7. Modern Draped Hijab (separate node toggled for female/hijab occupants) ---
    hijab_parts = []
    hijab_parts.append(add_ellipsoid("hijab_crown", (0.0, -0.076, 0.722), (0.098, 0.112, 0.116), m_hijab))
    hijab_parts.append(add_limb_tube("hijab_neck", (0.0, -0.082, 0.635), (0.0, -0.082, 0.515), 0.086, 0.145, m_hijab))
    hijab_parts.append(add_ellipsoid("hijab_chest", (0.0, -0.015, 0.485), (0.145, 0.095, 0.085), m_hijab))
    join_children_by_group("occ_hijab", hijab_parts, root)

    os.makedirs(MODELS, exist_ok=True)
    out_path = os.path.join(MODELS, "occupant-seated.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_texcoords=False,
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


def build_powertrain_chassis_glb():
    """
    Builds a crisp 3D cutaway rolling chassis in Blender showing real mechanical assemblies
    for EV (NEIRA / IONIQ 5), Parallel-Series Hybrid (SANTA FE 1.6T-GDi Hybrid), and Petrol ICE (STARGAZER).
    Facing +Y in Blender -> -Z front in Three.js!
    Nodes:
      chassis_frame, wheel_fl, wheel_fr, wheel_rl, wheel_rr,
      ev_battery_pack, hev_battery_pack, ice_engine_block,
      electric_motor, inverter_pe, transmission, fuel_tank
    """
    reset_scene()
    m_frame = make_mat("chassis_alu", (0.58, 0.62, 0.67, 1.0), metallic=0.82, roughness=0.34)
    m_dark = make_mat("chassis_dark", (0.14, 0.16, 0.19, 1.0), metallic=0.45, roughness=0.55)
    m_tire = make_mat("tire_rubber", (0.10, 0.11, 0.13, 1.0), metallic=0.05, roughness=0.82)
    m_rim = make_mat("alloy_rim", (0.78, 0.81, 0.85, 1.0), metallic=0.90, roughness=0.22)
    m_rotor = make_mat("brake_rotor", (0.52, 0.55, 0.58, 1.0), metallic=0.88, roughness=0.32)
    m_ev_blue = make_mat("ev_pack_blue", (0.0, 0.17, 0.37, 1.0), metallic=0.38, roughness=0.36)
    m_ev_cyan = make_mat("ev_pack_cyan", (0.0, 0.67, 0.82, 1.0), metallic=0.25, roughness=0.28)
    m_hv_orange = make_mat("hv_orange", (0.88, 0.36, 0.05, 1.0), metallic=0.15, roughness=0.4)
    m_engine_alu = make_mat("engine_alu", (0.68, 0.70, 0.73, 1.0), metallic=0.85, roughness=0.32)
    m_engine_cov = make_mat("engine_cover", (0.16, 0.18, 0.21, 1.0), metallic=0.2, roughness=0.48)
    m_motor_copper = make_mat("motor_copper", (0.76, 0.44, 0.22, 1.0), metallic=0.85, roughness=0.3)
    m_fuel = make_mat("fuel_tank", (0.34, 0.36, 0.40, 1.0), metallic=0.25, roughness=0.6)

    root = make_empty("powertrain_root")
    wb = 2.80
    half_wb = wb / 2.0
    track_half = 0.84
    wheel_r = 0.355

    # --- 1. Structural Rolling Chassis Frame & Suspension ---
    frame_parts = []
    # Main longitudinal aluminum frame rails
    for side in (-1.0, 1.0):
        frame_parts.append(add_box(f"rail_{side}", (side * 0.58, 0.0, 0.32), (0.08, 3.65, 0.09), m_frame, bevel=0.01))
        # Side rocker crash beam
        frame_parts.append(add_box(f"rocker_{side}", (side * 0.76, 0.0, 0.29), (0.07, 2.15, 0.08), m_dark, bevel=0.01))
    # Front & rear crash beams + crossmembers
    for y_pos, width in ((1.86, 1.48), (1.38, 1.32), (0.0, 1.46), (-1.38, 1.36), (-1.82, 1.42)):
        frame_parts.append(add_box(f"cross_{y_pos:.2f}", (0.0, y_pos, 0.34), (width, 0.09, 0.08), m_frame, bevel=0.01))
    # Front & Rear Drive Axles / Half-shafts
    frame_parts.append(add_cylinder("front_axle", (0.0, half_wb, wheel_r), 0.028, track_half * 1.92, m_dark, rot=(0, math.pi / 2, 0)))
    frame_parts.append(add_cylinder("rear_axle", (0.0, -half_wb, wheel_r), 0.028, track_half * 1.92, m_dark, rot=(0, math.pi / 2, 0)))
    # Suspension coilover struts at all 4 corners
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            frame_parts.append(add_cylinder(f"strut_{sx}_{sy}", (sx * 0.66, sy * half_wb, 0.54), 0.042, 0.36, m_dark))
            frame_parts.append(add_box(f"arm_{sx}_{sy}", (sx * 0.58, sy * half_wb, 0.31), (0.34, 0.14, 0.045), m_frame, bevel=0.008))
    join_children_by_group("chassis_frame", frame_parts, root)

    # --- 2. Four Spinning Multi-Spoke Wheels (separate nodes so R3F rotates them by speed!) ---
    wheel_specs = [
        ("wheel_fl", -track_half, half_wb),
        ("wheel_fr", track_half, half_wb),
        ("wheel_rl", -track_half, -half_wb),
        ("wheel_rr", track_half, -half_wb),
    ]
    for w_name, wx, wy in wheel_specs:
        w_parent = make_empty(w_name, loc=(wx, wy, wheel_r), parent=root)
        w_parts = []
        # Outer tire
        w_parts.append(add_cylinder(f"{w_name}_tire", (0, 0, 0), wheel_r, 0.23, m_tire, rot=(0, math.pi / 2, 0), segs=32, bevel=0.025))
        # Inner rim barrel
        w_parts.append(add_cylinder(f"{w_name}_rim", (0, 0, 0), wheel_r * 0.66, 0.238, m_dark, rot=(0, math.pi / 2, 0), segs=24))
        # Brake rotor disc
        w_parts.append(add_cylinder(f"{w_name}_disc", (-0.04 if wx > 0 else 0.04, 0, 0), wheel_r * 0.50, 0.025, m_rotor, rot=(0, math.pi / 2, 0), segs=24))
        # 5 machined spokes on outer face
        face_x = 0.105 if wx > 0 else -0.105
        for s_i in range(5):
            ang = (s_i / 5.0) * math.tau
            sy = math.cos(ang) * (wheel_r * 0.32)
            sz = math.sin(ang) * (wheel_r * 0.32)
            w_parts.append(add_box(f"{w_name}_sp_{s_i}", (face_x, sy, sz), (0.022, 0.048, wheel_r * 0.62), m_rim, rot=(ang + math.pi / 2, 0, 0), bevel=0.004))
        w_parts.append(add_cylinder(f"{w_name}_hub", (face_x, 0, 0), 0.06, 0.032, m_ev_blue, rot=(0, math.pi / 2, 0), segs=16))
        join_children_by_group(f"{w_name}_mesh", w_parts, w_parent)

    # --- 3. Full Underbody EV Modular Battery Pack (NEIRA / IONIQ 5) ---
    ev_parts = []
    ev_parts.append(add_box("ev_tray", (0.0, 0.0, 0.28), (1.36, 2.08, 0.13), m_ev_blue, bevel=0.015))
    # 8 visible modular battery cell banks on top for Bluelink modular architecture clarity
    for row_i in range(4):
        for col_i in (-1, 1):
            by = -0.68 + row_i * 0.45
            bx = col_i * 0.33
            ev_parts.append(add_box(f"ev_mod_{row_i}_{col_i}", (bx, by, 0.355), (0.56, 0.37, 0.045), m_ev_cyan, bevel=0.008))
    ev_parts.append(add_box("ev_hv_box", (0.0, 1.06, 0.35), (0.34, 0.22, 0.10), m_hv_orange, bevel=0.01))
    join_children_by_group("ev_battery_pack", ev_parts, root)

    # --- 4. Compact Hybrid Lithium-Ion Battery Pack (1.49 kWh under rear seats) ---
    hev_parts = []
    hev_parts.append(add_box("hev_tray", (0.0, -0.78, 0.35), (0.96, 0.56, 0.16), m_ev_blue, bevel=0.014))
    hev_parts.append(add_box("hev_top", (0.0, -0.78, 0.44), (0.82, 0.44, 0.035), m_ev_cyan, bevel=0.006))
    hev_parts.append(add_box("hev_bms", (0.32, -0.52, 0.39), (0.20, 0.14, 0.09), m_hv_orange, bevel=0.008))
    join_children_by_group("hev_battery_pack", hev_parts, root)

    # --- 5. Sculpted 4-Cylinder Turbo Engine Block (1.6T-GDi Hybrid / 1.5L MPI ICE) ---
    eng_parts = []
    # Main aluminum block & cylinder head
    eng_parts.append(add_box("eng_block", (-0.18, 1.38, 0.52), (0.48, 0.42, 0.36), m_engine_alu, bevel=0.018))
    eng_parts.append(add_box("eng_valvecover", (-0.18, 1.38, 0.72), (0.44, 0.36, 0.08), m_engine_cov, bevel=0.012))
    # 4 Intake Manifold Runners
    for i in range(4):
        rx = -0.34 + i * 0.105
        eng_parts.append(add_cylinder(f"intake_{i}", (rx, 1.59, 0.62), 0.032, 0.18, m_dark, rot=(math.pi / 3, 0, 0), segs=14))
    # Turbocharger / Exhaust Collector Housing
    eng_parts.append(add_cylinder("turbo_housing", (-0.18, 1.15, 0.58), 0.085, 0.14, m_engine_alu, rot=(0, math.pi / 2, 0), segs=20))
    # Front Radiator Core
    eng_parts.append(add_box("radiator", (0.0, 1.76, 0.54), (0.98, 0.07, 0.42), m_dark, bevel=0.008))
    # Exhaust pipe running rearward + muffler
    eng_parts.append(add_cylinder("exhaust_pipe", (-0.28, -0.15, 0.25), 0.032, 2.55, m_frame, rot=(math.pi / 2, 0, 0), segs=14))
    eng_parts.append(add_cylinder("muffler", (-0.34, -1.55, 0.27), 0.10, 0.44, m_frame, rot=(math.pi / 2, 0, 0), segs=18))
    join_children_by_group("ice_engine_block", eng_parts, root)

    # --- 6. Electric Traction Motor (PMSM) ---
    mot_parts = []
    mot_parts.append(add_cylinder("pmsm_housing", (0.18, 1.38, 0.40), 0.165, 0.34, m_engine_alu, rot=(0, math.pi / 2, 0), segs=28, bevel=0.012))
    mot_parts.append(add_cylinder("pmsm_stator", (0.18, 1.38, 0.40), 0.172, 0.12, m_motor_copper, rot=(0, math.pi / 2, 0), segs=28))
    join_children_by_group("electric_motor", mot_parts, root)

    # --- 7. Power Electronics (PE) Inverter Module ---
    inv_parts = []
    inv_parts.append(add_box("pe_housing", (0.20, 1.38, 0.64), (0.36, 0.30, 0.12), m_frame, bevel=0.012))
    inv_parts.append(add_box("pe_hv_cap", (0.20, 1.24, 0.66), (0.16, 0.08, 0.06), m_hv_orange, bevel=0.006))
    join_children_by_group("inverter_pe", inv_parts, root)

    # --- 8. 6-Speed AT / iVT Transmission Gearbox ---
    trans_parts = []
    trans_parts.append(add_cylinder("gearbox_case", (0.04, 1.38, 0.42), 0.15, 0.30, m_dark, rot=(0, math.pi / 2, 0), segs=24, bevel=0.01))
    join_children_by_group("transmission", trans_parts, root)

    # --- 9. Rear Underfloor Fuel Tank ---
    fuel_parts = []
    fuel_parts.append(add_box("fuel_main", (0.16, -1.16, 0.33), (0.86, 0.52, 0.22), m_fuel, bevel=0.025))
    join_children_by_group("fuel_tank", fuel_parts, root)

    os.makedirs(MODELS, exist_ok=True)
    out_path = os.path.join(MODELS, "powertrain-chassis.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_texcoords=False,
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


if __name__ == "__main__":
    build_occupant_glb()
    build_powertrain_chassis_glb()

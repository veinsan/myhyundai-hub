"""Builds 3 vector-accurate, model-specific interior cockpit GLBs in Blender 5.3.1:
  1. public/models/interior-neira-ev.glb           (Hyundai NEIRA 2026: curved dual 12.3" display, floating console, V2L, BOSE, panoramic roof frame, SBW)
  2. public/models/interior-ioniq5.glb             (Hyundai IONIQ 5: signature WHITE-bezel dual 12.3" display, magnetic pad, 2-spoke pixel wheel, Universal Island)
  3. public/models/interior-stargazer-cartenz.glb  (Hyundai STARGAZER Cartenz 2026: sleek low integrated dual display, column SBW, open storage console, roof rear AC)

Coordinate system in Blender:
  +X = right side (Indonesian RHD driver side) -> Three.js +X
  +Y = forward (towards hood/windshield)       -> Three.js -Z (with export_yup=True)
  +Z = up (towards roof)                       -> Three.js +Y

Rotation convention around +X in Blender (right-hand rule):
  Negative X rotation tilts a rear-facing normal (-Y, facing driver) UPWARD (+Z) toward the driver's eyes!

Every dimension is anchored to the exact millimeter bounds of neira-ev.glb, ioniq5.glb, and stargazer-cartenz.glb
so ZERO exterior clipping occurs and the original car GLBs are NEVER modified.
Plain binary GLB without Draco/Meshopt or external textures (strict CSP connect-src 'self').
"""

import math
import os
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


def add_box(name, loc, size, mat, rot=(0, 0, 0), parent=None, bevel=0.008):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat)
    if bevel > 0:
        bpy.context.view_layer.objects.active = ob
        mod = ob.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.angle_limit = 0.55
        bpy.ops.object.convert(target="MESH")
    for p in ob.data.polygons:
        p.use_smooth = True
    if parent:
        ob.parent = parent
    return ob


def add_cyl(name, loc, r, depth, mat, rot=(0, 0, 0), parent=None, segs=24, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=r, depth=depth, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    if bevel > 0:
        bpy.context.view_layer.objects.active = ob
        mod = ob.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.angle_limit = 0.55
        bpy.ops.object.convert(target="MESH")
    for p in ob.data.polygons:
        p.use_smooth = True
    if parent:
        ob.parent = parent
    return ob


def add_torus(name, loc, major_r, minor_r, mat, rot=(0, 0, 0), parent=None, major_segs=40, minor_segs=14):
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
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    if parent:
        ob.parent = parent
    return ob


def build_common_palette():
    return {
        "dash_dark": make_mat("int_dash_dark", (0.11, 0.12, 0.14, 1.0), metallic=0.05, roughness=0.68),
        "dash_mid": make_mat("int_dash_mid", (0.20, 0.21, 0.23, 1.0), metallic=0.05, roughness=0.62),
        "dash_sand": make_mat("int_dash_sand", (0.76, 0.74, 0.70, 1.0), metallic=0.02, roughness=0.70),
        "bezel_black": make_mat("int_bezel_black", (0.04, 0.045, 0.055, 1.0), metallic=0.18, roughness=0.14),
        "bezel_white": make_mat("int_bezel_white", (0.92, 0.91, 0.89, 1.0), metallic=0.04, roughness=0.26),
        "screen_bg": make_mat(
            "int_screen_bg",
            (0.03, 0.06, 0.11, 1.0),
            metallic=0.1,
            roughness=0.1,
            emission=(0.04, 0.12, 0.22, 1.0),
            emission_strength=0.95,
        ),
        "ui_cyan": make_mat(
            "int_ui_cyan",
            (0.0, 0.72, 0.88, 1.0),
            metallic=0.0,
            roughness=0.2,
            emission=(0.0, 0.76, 0.94, 1.0),
            emission_strength=1.65,
        ),
        "ui_white": make_mat(
            "int_ui_white",
            (0.95, 0.97, 1.0, 1.0),
            metallic=0.0,
            roughness=0.2,
            emission=(0.95, 0.98, 1.0, 1.0),
            emission_strength=1.45,
        ),
        "ui_green": make_mat(
            "int_ui_green",
            (0.12, 0.72, 0.38, 1.0),
            metallic=0.0,
            roughness=0.2,
            emission=(0.14, 0.78, 0.44, 1.0),
            emission_strength=1.45,
        ),
        "ui_amber": make_mat(
            "int_ui_amber",
            (0.92, 0.62, 0.14, 1.0),
            metallic=0.0,
            roughness=0.2,
            emission=(0.95, 0.66, 0.18, 1.0),
            emission_strength=1.35,
        ),
        "ambient_cyan": make_mat(
            "int_ambient_cyan",
            (0.0, 0.67, 0.84, 1.0),
            metallic=0.0,
            roughness=0.2,
            emission=(0.0, 0.68, 0.86, 1.0),
            emission_strength=1.3,
        ),
        "silver": make_mat("int_silver", (0.74, 0.77, 0.81, 1.0), metallic=0.86, roughness=0.26),
        "chrome": make_mat("int_chrome", (0.87, 0.89, 0.92, 1.0), metallic=0.95, roughness=0.14),
        "leather": make_mat("int_leather", (0.13, 0.14, 0.16, 1.0), metallic=0.04, roughness=0.50),
        "mirror_glass": make_mat("int_mirror", (0.55, 0.60, 0.66, 1.0), metallic=0.92, roughness=0.06),
        "headliner": make_mat("int_headliner", (0.82, 0.81, 0.79, 1.0), metallic=0.0, roughness=0.88),
        "rubber": make_mat("int_rubber", (0.09, 0.095, 0.10, 1.0), metallic=0.02, roughness=0.85),
    }


def add_dual_screen_graphics(screen_grp, local_driver_x, local_center_x, m, mode="ev"):
    """Adds coplanar geometric 3D vector gauge rings, ADAS lanes, SoC/fuel bar, and AVNT nav tiles inside screen_grp."""
    face_y = -0.0155  # Strictly in front of LCD surface (-0.012) toward driver (-Y)
    # Driver Instrument Cluster (Right side, +X): twin speed & power/tach dial rings
    add_torus(
        "dial_right",
        (local_driver_x + 0.095, face_y, 0.004),
        0.046,
        0.0042,
        m["ui_cyan"],
        rot=(math.pi / 2, 0, 0),
        parent=screen_grp,
        major_segs=30,
        minor_segs=8,
    )
    add_torus(
        "dial_left",
        (local_driver_x - 0.095, face_y, 0.004),
        0.046,
        0.0042,
        m["ui_white"],
        rot=(math.pi / 2, 0, 0),
        parent=screen_grp,
        major_segs=30,
        minor_segs=8,
    )
    # Center dial inner tick bars + Hyundai SmartSense lane-keep road graphic
    add_box("dial_r_val", (local_driver_x + 0.095, face_y - 0.001, 0.004), (0.036, 0.002, 0.014), m["ui_white"], parent=screen_grp, bevel=0)
    add_box("dial_l_val", (local_driver_x - 0.095, face_y - 0.001, 0.004), (0.032, 0.002, 0.012), m["ui_cyan"], parent=screen_grp, bevel=0)
    add_box("lane_l", (local_driver_x - 0.028, face_y, 0.006), (0.004, 0.002, 0.068), m["ui_cyan"], rot=(0, 0.12, 0), parent=screen_grp, bevel=0)
    add_box("lane_r", (local_driver_x + 0.028, face_y, 0.006), (0.004, 0.002, 0.068), m["ui_cyan"], rot=(0, -0.12, 0), parent=screen_grp, bevel=0)
    add_box("adas_car", (local_driver_x, face_y - 0.001, -0.006), (0.018, 0.002, 0.024), m["ui_white"], parent=screen_grp, bevel=0)
    # Bottom Battery SoC / Range bar
    add_box("soc_bar_bg", (local_driver_x, face_y, -0.052), (0.17, 0.002, 0.009), m["dash_mid"], parent=screen_grp, bevel=0)
    add_box(
        "soc_bar_fill",
        (local_driver_x - 0.016, face_y - 0.001, -0.052),
        (0.132, 0.002, 0.008),
        m["ui_green"] if mode == "ev" else m["ui_amber"],
        parent=screen_grp,
        bevel=0,
    )

    # Center Infotainment AVNT: Split Navigation Map + Media & Climate Status Cards
    add_box("nav_card", (local_center_x + 0.045, face_y, 0.004), (0.155, 0.002, 0.102), m["ui_cyan"], parent=screen_grp, bevel=0)
    add_box("nav_route_v", (local_center_x + 0.045, face_y - 0.001, 0.004), (0.012, 0.002, 0.088), m["ui_white"], parent=screen_grp, bevel=0)
    add_box("nav_route_h", (local_center_x + 0.068, face_y - 0.001, 0.022), (0.052, 0.002, 0.010), m["ui_white"], parent=screen_grp, bevel=0)
    add_box("nav_pin", (local_center_x + 0.045, face_y - 0.002, -0.018), (0.016, 0.002, 0.016), m["ui_green"], parent=screen_grp, bevel=0)
    add_box("media_tile1", (local_center_x - 0.092, face_y, 0.028), (0.088, 0.002, 0.044), m["ui_white"], parent=screen_grp, bevel=0)
    add_box("media_tile2", (local_center_x - 0.092, face_y, -0.025), (0.088, 0.002, 0.044), m["ui_green"], parent=screen_grp, bevel=0)


def add_overhead_pillars_and_doors(
    parent,
    width_half,
    floor_z,
    roof_z,
    dash_y,
    m,
    has_sunroof=True,
    has_rear_ac=False,
    door_accent_mat=None,
):
    """Adds sculpted full-length front door cards, interior A/B-pillar trims, side mirrors, rearview mirror, sun visors, and roof consoles."""
    # Group overhead pieces under an `overhead_cutaway_hide` empty so X-Ray top-down can hide them cleanly!
    overhead = make_empty("overhead_cutaway_hide", parent=parent)

    # Rearview Mirror mounted cleanly at top center of windshield
    mirror_y = dash_y - 0.12
    mirror_z = roof_z - 0.135
    add_cyl("mirror_stem", (0.0, mirror_y + 0.04, mirror_z + 0.048), 0.010, 0.09, m["dash_dark"], rot=(-0.45, 0, 0), parent=overhead, segs=12)
    add_box("mirror_housing", (0.0, mirror_y, mirror_z), (0.24, 0.024, 0.062), m["bezel_black"], parent=overhead, bevel=0.006)
    add_box("mirror_face", (0.0, mirror_y - 0.013, mirror_z), (0.228, 0.003, 0.052), m["mirror_glass"], parent=overhead, bevel=0)

    # Overhead Dome / Bluelink SOS Console
    add_box("overhead_console", (0.0, mirror_y - 0.09, roof_z - 0.032), (0.18, 0.22, 0.032), m["headliner"], parent=overhead, bevel=0.006)
    add_box("dome_light_l", (-0.048, mirror_y - 0.09, roof_z - 0.049), (0.042, 0.055, 0.004), m["ui_white"], parent=overhead, bevel=0)
    add_box("dome_light_r", (0.048, mirror_y - 0.09, roof_z - 0.049), (0.042, 0.055, 0.004), m["ui_white"], parent=overhead, bevel=0)

    # Twin Folded Sun Visors (tilted along windshield rake: -0.18 rad around X)
    for side in (-1.0, 1.0):
        add_box(
            f"visor_{side}",
            (side * (width_half * 0.48), mirror_y - 0.02, roof_z - 0.048),
            (0.36, 0.14, 0.018),
            m["headliner"],
            rot=(-0.18, 0, 0),
            parent=overhead,
            bevel=0.006,
        )

    # Panoramic Sunroof Overhead Frame (NEIRA / IONIQ 5)
    if has_sunroof:
        for side in (-1.0, 1.0):
            add_box(
                f"sunroof_rail_{side}",
                (side * (width_half * 0.60), -0.24, roof_z - 0.024),
                (0.055, 1.12, 0.025),
                m["dash_dark"],
                parent=overhead,
                bevel=0.004,
            )
        add_box("sunroof_cross_f", (0.0, 0.30, roof_z - 0.024), (width_half * 1.24, 0.06, 0.025), m["dash_dark"], parent=overhead, bevel=0.004)
        add_box("sunroof_cross_r", (0.0, -0.78, roof_z - 0.024), (width_half * 1.24, 0.06, 0.025), m["dash_dark"], parent=overhead, bevel=0.004)

    # Roof-Mounted Rear AC Blower Console (STARGAZER Cartenz — visible in Row 2 & Row 3 POV!)
    if has_rear_ac:
        add_box("rear_ac_pod", (0.0, -0.22, roof_z - 0.048), (0.46, 0.24, 0.064), m["headliner"], parent=overhead, bevel=0.012)
        for vx in (-0.14, 0.0, 0.14):
            add_box(f"rear_ac_vent_{vx:.2f}", (vx, -0.34, roof_z - 0.054), (0.09, 0.02, 0.032), m["dash_dark"], parent=overhead, bevel=0.003)

    # Left & Right Full-Detail Front Door Cards + Sloped Interior A-Pillars + B-Pillars (for left/right eye gaze!)
    accent = door_accent_mat or m["dash_sand"]
    inner_x = width_half - 0.04
    for side in (-1.0, 1.0):
        dx = side * inner_x
        # Upper door beltline sill (runs cleanly from dashboard back to B-pillar)
        add_box(f"door_sill_{side}", (dx, 0.32, floor_z + 0.58), (0.06, 0.96, 0.085), m["dash_dark"], parent=parent, bevel=0.014)
        # Soft-touch contrast mid door panel + horizontal ambient glow strip
        add_box(f"door_panel_mid_{side}", (dx + side * 0.012, 0.32, floor_z + 0.34), (0.036, 0.94, 0.38), accent, parent=parent, bevel=0.01)
        add_box(f"door_ambient_{side}", (dx - side * 0.018, 0.36, floor_z + 0.52), (0.008, 0.78, 0.009), m["ambient_cyan"], parent=parent, bevel=0)
        # Sculpted leather armrest bolster
        add_box(f"door_armrest_{side}", (dx - side * 0.042, 0.32, floor_z + 0.41), (0.085, 0.66, 0.056), m["leather"], parent=parent, bevel=0.014)
        # Window switch bank on armrest
        add_box(f"door_switches_{side}", (dx - side * 0.042, 0.46, floor_z + 0.442), (0.046, 0.14, 0.012), m["bezel_black"], parent=parent, bevel=0.002)
        # Satin silver interior door pull handle
        add_box(f"door_handle_{side}", (dx - side * 0.048, 0.58, floor_z + 0.50), (0.022, 0.125, 0.024), m["silver"], parent=parent, bevel=0.005)
        # Lower door storage map pocket + BOSE speaker grille ring
        add_box(f"door_pocket_{side}", (dx - side * 0.018, 0.24, floor_z + 0.16), (0.045, 0.48, 0.11), m["dash_dark"], parent=parent, bevel=0.008)
        add_cyl(f"bose_spk_{side}", (dx - side * 0.016, 0.64, floor_z + 0.21), 0.086, 0.016, m["dash_mid"], rot=(0, math.pi / 2, 0), parent=parent, segs=24)
        add_torus(f"bose_ring_{side}", (dx - side * 0.024, 0.64, floor_z + 0.21), 0.084, 0.006, m["silver"], rot=(0, math.pi / 2, 0), parent=parent, major_segs=24, minor_segs=8)
        # A-pillar interior tweeter pod + sloped interior A-pillar fabric trim
        add_cyl(f"tweeter_{side}", (dx - side * 0.022, dash_y - 0.06, floor_z + 0.65), 0.030, 0.018, m["dash_dark"], rot=(0, math.pi / 2, 0), parent=parent, segs=18)
        ap_h = (roof_z - 0.04) - (floor_z + 0.64)
        add_box(
            f"a_pillar_{side}",
            (dx - side * 0.045, dash_y - 0.16, floor_z + 0.64 + ap_h * 0.48),
            (0.052, 0.065, ap_h * 1.15),
            m["headliner"],
            rot=(0.66, side * 0.16, 0),
            parent=overhead,
            bevel=0.008,
        )
        # Interior B-pillar trim with silver seat-belt anchor slide (visible when glancing far left/right!)
        bp_h = (roof_z - 0.05) - (floor_z + 0.40)
        add_box(
            f"b_pillar_{side}",
            (dx - side * 0.02, -0.18, floor_z + 0.40 + bp_h * 0.5),
            (0.052, 0.095, bp_h),
            m["headliner"],
            parent=overhead,
            bevel=0.008,
        )
        add_box(
            f"belt_loop_{side}",
            (dx - side * 0.048, -0.18, floor_z + 0.86),
            (0.014, 0.038, 0.062),
            m["silver"],
            parent=overhead,
            bevel=0.003,
        )


def add_pedals(parent, driver_x, dash_y, floor_z, m):
    """Adds sculpted aluminum Accelerator and Brake pedals in the Indonesian RHD driver footwell."""
    add_box("pedal_brake", (driver_x - 0.05, dash_y + 0.04, floor_z + 0.14), (0.095, 0.018, 0.065), m["silver"], rot=(-0.45, 0, 0), parent=parent, bevel=0.004)
    add_box("pedal_accel", (driver_x + 0.09, dash_y + 0.07, floor_z + 0.13), (0.052, 0.018, 0.145), m["silver"], rot=(-0.52, 0, 0), parent=parent, bevel=0.004)


def export_glb(filename):
    os.makedirs(MODELS, exist_ok=True)
    out_path = os.path.join(MODELS, filename)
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


def build_neira_interior():
    """
    Hyundai NEIRA EV 2026 Indonesia interior (anchored to neira-ev.glb:
    cabin_cockpit X[-0.70..0.70], Z_up[0.364..1.168], Y_fwd[-0.10..1.18]).
    """
    reset_scene()
    m = build_common_palette()
    root = make_empty("interior_neira_root")

    w_half = 0.70
    floor_z = 0.370
    roof_z = 1.65
    dash_y = 0.88
    driver_x = 0.345

    # 1. Sculpted 2-Tier Modern SUV Dashboard (Dark Slate Top + Creamy Sand Mid + EV Cyan Ambient Strip)
    add_box("dash_upper_cowl", (0.0, dash_y + 0.05, floor_z + 0.59), (w_half * 1.94, 0.42, 0.135), m["dash_dark"], parent=root, bevel=0.024)
    add_box("dash_mid_fascia", (0.0, dash_y - 0.02, floor_z + 0.44), (w_half * 1.90, 0.32, 0.175), m["dash_sand"], parent=root, bevel=0.018)
    add_box("dash_lower_knee", (0.0, dash_y + 0.04, floor_z + 0.28), (w_half * 1.86, 0.26, 0.16), m["dash_dark"], parent=root, bevel=0.014)
    # Passenger-side glovebox seam & satin handle
    add_box("glovebox_handle", (-0.36, dash_y - 0.172, floor_z + 0.33), (0.11, 0.012, 0.022), m["silver"], parent=root, bevel=0.003)
    # Center dashboard BOSE mesh speaker grille
    add_box("dash_center_spk", (0.0, dash_y + 0.11, floor_z + 0.662), (0.28, 0.12, 0.010), m["dash_mid"], parent=root, bevel=0.003)
    # Full-width EV Cyan Ambient Light Strip & Horizontal Slim Air Vent Slot
    add_box("ambient_strip", (0.0, dash_y - 0.184, floor_z + 0.515), (w_half * 1.82, 0.012, 0.010), m["ambient_cyan"], parent=root, bevel=0.002)
    add_box("vent_slot_full", (0.0, dash_y - 0.182, floor_z + 0.475), (w_half * 1.76, 0.016, 0.036), m["bezel_black"], parent=root, bevel=0.003)
    for vx in (-0.54, -0.18, 0.08, 0.54):
        add_box(f"vent_fin_{vx:.2f}", (vx, dash_y - 0.188, floor_z + 0.475), (0.14, 0.012, 0.008), m["silver"], parent=root, bevel=0.001)

    # 2. Panoramic Integrated Dual 12.3" TFT LCD Display (Tilted -0.10 rad UP toward driver's eyes!)
    scr_y = dash_y - 0.09
    scr_z = floor_z + 0.725
    scr_grp = make_empty("dual_screen_grp", loc=(0.14, scr_y, scr_z), rot=(-0.10, 0, 0), parent=root)
    add_box("dual_screen_bezel", (0.0, 0.0, 0.0), (0.86, 0.024, 0.172), m["bezel_black"], parent=scr_grp, bevel=0.006)
    add_box("dual_screen_panel", (0.0, -0.012, 0.0), (0.83, 0.005, 0.148), m["screen_bg"], parent=scr_grp, bevel=0)
    add_dual_screen_graphics(scr_grp, driver_x - 0.14, -0.04 - 0.14, m, mode="ev")

    # 3. Digital Dual-Zone Climate Control Panel + Physical Silver Dials (Tilted -0.32 rad UP toward driver!)
    ac_grp = make_empty("ac_panel_grp", loc=(0.0, dash_y - 0.175, floor_z + 0.37), rot=(-0.32, 0, 0), parent=root)
    add_box("ac_panel", (0.0, 0.0, 0.0), (0.32, 0.038, 0.095), m["bezel_black"], parent=ac_grp, bevel=0.006)
    for tx in (-0.11, 0.11):
        add_cyl(f"ac_dial_{tx:.2f}", (tx, -0.022, 0.0), 0.022, 0.022, m["silver"], rot=(math.pi / 2, 0, 0), parent=ac_grp, segs=20)
    add_box("ac_readout", (0.0, -0.020, 0.006), (0.12, 0.004, 0.028), m["ui_cyan"], parent=ac_grp, bevel=0)

    # 4. Modern EV 3-Spoke Steering Wheel (RHD Right Side, tilted -0.36 rad UP toward driver's eyes!)
    sw_y = dash_y - 0.27
    sw_z = floor_z + 0.625
    sw_grp = make_empty("steering_wheel_neira", loc=(driver_x, sw_y, sw_z), rot=(-0.36, 0, 0), parent=root)
    add_cyl("col_shroud", (0.0, 0.12, 0.0), 0.056, 0.22, m["dash_dark"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=20)
    add_torus("wheel_rim", (0.0, 0.0, 0.0), 0.178, 0.020, m["leather"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=40, minor_segs=14)
    add_cyl("wheel_hub", (0.0, -0.012, -0.008), 0.068, 0.042, m["leather"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24, bevel=0.008)
    for px in (-0.027, -0.009, 0.009, 0.027):
        add_box(f"sw_pix_{px:.3f}", (px, -0.035, -0.006), (0.010, 0.004, 0.010), m["ui_white"], parent=sw_grp, bevel=0)
    add_box("spoke_l", (-0.11, 0.0, -0.005), (0.12, 0.022, 0.036), m["dash_mid"], parent=sw_grp, bevel=0.005)
    add_box("spoke_r", (0.11, 0.0, -0.005), (0.12, 0.022, 0.036), m["dash_mid"], parent=sw_grp, bevel=0.005)
    add_box("spoke_b", (0.0, 0.0, -0.10), (0.046, 0.022, 0.13), m["silver"], parent=sw_grp, bevel=0.006)
    add_box("btn_pod_l", (-0.105, -0.014, -0.005), (0.056, 0.014, 0.044), m["bezel_black"], parent=sw_grp, bevel=0.003)
    add_box("btn_pod_r", (0.105, -0.014, -0.005), (0.056, 0.014, 0.044), m["bezel_black"], parent=sw_grp, bevel=0.003)
    # Column-mounted Shift-by-Wire (SBW) stalk + Regen Paddles
    add_cyl("sbw_stalk", (-0.095, 0.055, -0.048), 0.016, 0.11, m["silver"], rot=(0, math.pi / 2, 0.35), parent=sw_grp, segs=16)
    add_box("paddle_l", (-0.115, 0.045, 0.032), (0.042, 0.012, 0.068), m["silver"], parent=sw_grp, bevel=0.003)
    add_box("paddle_r", (0.115, 0.045, 0.032), (0.042, 0.012, 0.068), m["silver"], parent=sw_grp, bevel=0.003)

    # 5. Floating EV Center Console (Open flat EV floor underneath + wireless charger + cupholders + V2L)
    add_box("console_bridge", (0.0, 0.34, floor_z + 0.31), (0.24, 0.72, 0.075), m["dash_dark"], parent=root, bevel=0.014)
    add_box("console_armrest", (0.0, 0.04, floor_z + 0.39), (0.24, 0.34, 0.12), m["leather"], parent=root, bevel=0.02)
    add_box("console_rear_support", (0.0, 0.05, floor_z + 0.18), (0.22, 0.32, 0.34), m["dash_mid"], parent=root, bevel=0.012)
    add_cyl("cup_1", (-0.055, 0.44, floor_z + 0.352), 0.042, 0.012, m["bezel_black"], parent=root, segs=20)
    add_cyl("cup_2", (0.055, 0.44, floor_z + 0.352), 0.042, 0.012, m["bezel_black"], parent=root, segs=20)
    add_box("wireless_pad", (0.0, 0.59, floor_z + 0.352), (0.14, 0.17, 0.012), m["rubber"], parent=root, bevel=0.003)
    add_box("v2l_outlet", (0.0, 0.23, floor_z + 0.14), (0.09, 0.02, 0.075), m["bezel_black"], parent=root, bevel=0.004)
    add_box("v2l_badge", (0.0, 0.242, floor_z + 0.14), (0.045, 0.004, 0.016), m["ui_cyan"], parent=root, bevel=0)

    add_overhead_pillars_and_doors(root, w_half, floor_z, roof_z, dash_y, m, has_sunroof=True, has_rear_ac=False, door_accent_mat=m["dash_sand"])
    add_pedals(root, driver_x, dash_y, floor_z, m)
    export_glb("interior-neira-ev.glb")


def build_ioniq5_interior():
    """
    Hyundai IONIQ 5 Indonesia interior (anchored to ioniq5.glb:
    cabin_cockpit X[-0.70..0.70], Z_up[0.325..1.155], Y_fwd[-0.12..1.16]).
    Iconic signatures: WHITE-BEZEL dual 12.3" floating display, magnetic pad, 2-spoke pixel wheel, Universal Island console.
    """
    reset_scene()
    m = build_common_palette()
    root = make_empty("interior_ioniq5_root")

    w_half = 0.70
    floor_z = 0.330
    roof_z = 1.52
    dash_y = 0.86
    driver_x = 0.345

    # 1. Ultra-Minimalist Flat-Horizontal "Living Space" Dashboard
    add_box("i5_dash_top", (0.0, dash_y + 0.08, floor_z + 0.57), (w_half * 1.94, 0.40, 0.10), m["dash_mid"], parent=root, bevel=0.018)
    add_box("i5_dash_lower", (0.0, dash_y + 0.04, floor_z + 0.42), (w_half * 1.88, 0.28, 0.18), m["dash_sand"], parent=root, bevel=0.016)
    add_box("i5_vent_bar", (0.0, dash_y - 0.115, floor_z + 0.505), (w_half * 1.82, 0.018, 0.032), m["bezel_black"], parent=root, bevel=0.003)
    add_box("i5_vent_trim", (0.0, dash_y - 0.125, floor_z + 0.505), (w_half * 1.80, 0.008, 0.008), m["silver"], parent=root, bevel=0)

    # 2. ICONIC WHITE-BEZEL Floating Dual 12.3" Panoramic Display + Fabric Magnetic Pad on Right (Tilted -0.08 rad UP!)
    scr_y = dash_y - 0.08
    scr_z = floor_z + 0.695
    scr_grp = make_empty("i5_screen_grp", loc=(0.16, scr_y, scr_z), rot=(-0.08, 0, 0), parent=root)
    add_box("i5_white_frame", (0.0, 0.0, 0.0), (0.96, 0.022, 0.178), m["bezel_white"], parent=scr_grp, bevel=0.007)
    add_box("i5_cluster_lcd", (driver_x - 0.16, -0.012, 0.0), (0.31, 0.005, 0.142), m["screen_bg"], parent=scr_grp, bevel=0)
    add_box("i5_avnt_lcd", (-0.01 - 0.16, -0.012, 0.0), (0.31, 0.005, 0.142), m["screen_bg"], parent=scr_grp, bevel=0)
    add_box("i5_magnetic_pad", (0.57 - 0.16, -0.012, 0.0), (0.11, 0.008, 0.142), m["dash_sand"], parent=scr_grp, bevel=0.004)
    add_dual_screen_graphics(scr_grp, driver_x - 0.16, -0.01 - 0.16, m, mode="ev")

    # Slim Gloss-Black Capacitive Climate Bar underneath center screen (Tilted -0.25 rad UP!)
    clim_grp = make_empty("i5_climate_grp", loc=(-0.01, dash_y - 0.125, floor_z + 0.42), rot=(-0.25, 0, 0), parent=root)
    add_box("i5_climate_bar", (0.0, 0.0, 0.0), (0.34, 0.032, 0.075), m["bezel_black"], parent=clim_grp, bevel=0.005)
    add_box("i5_climate_ui", (0.0, -0.018, 0.0), (0.28, 0.004, 0.018), m["ui_white"], parent=clim_grp, bevel=0)

    # 3. ICONIC IONIQ 5 TWO-SPOKE Steering Wheel with 4 Glowing Parametric Pixel LEDs & Drive Mode Button (-0.35 rad UP!)
    sw_y = dash_y - 0.26
    sw_z = floor_z + 0.595
    sw_grp = make_empty("steering_wheel_ioniq5", loc=(driver_x, sw_y, sw_z), rot=(-0.35, 0, 0), parent=root)
    add_cyl("i5_col", (0.0, 0.12, 0.0), 0.054, 0.22, m["dash_mid"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=20)
    add_torus("i5_rim", (0.0, 0.0, 0.0), 0.175, 0.019, m["dash_sand"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=40, minor_segs=14)
    add_box("i5_hub", (0.0, -0.012, -0.008), (0.145, 0.042, 0.095), m["dash_sand"], parent=sw_grp, bevel=0.018)
    for px in (-0.033, -0.011, 0.011, 0.033):
        add_box(f"i5_px_{px:.3f}", (px, -0.035, -0.006), (0.012, 0.004, 0.012), m["ui_cyan"], parent=sw_grp, bevel=0)
    add_box("i5_spoke_l", (-0.115, 0.0, -0.006), (0.11, 0.020, 0.038), m["bezel_white"], parent=sw_grp, bevel=0.006)
    add_box("i5_spoke_r", (0.115, 0.0, -0.006), (0.11, 0.020, 0.038), m["bezel_white"], parent=sw_grp, bevel=0.006)
    add_cyl("i5_drive_mode_btn", (-0.078, -0.014, -0.072), 0.022, 0.018, m["silver"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=20)
    add_cyl("i5_sbw", (-0.095, 0.055, -0.045), 0.017, 0.115, m["silver"], rot=(0, math.pi / 2, 0.35), parent=sw_grp, segs=16)
    add_box("i5_pad_l", (-0.112, 0.045, 0.03), (0.040, 0.010, 0.068), m["silver"], parent=sw_grp, bevel=0.003)
    add_box("i5_pad_r", (0.112, 0.045, 0.03), (0.040, 0.010, 0.068), m["silver"], parent=sw_grp, bevel=0.003)

    # 4. ICONIC "UNIVERSAL ISLAND" Sliding Center Console (Detached from dash, open flat E-GMP floor!)
    add_box("island_base", (0.0, 0.12, floor_z + 0.14), (0.24, 0.62, 0.24), m["dash_sand"], parent=root, bevel=0.022)
    add_box("island_top_tray", (0.0, 0.22, floor_z + 0.28), (0.24, 0.42, 0.04), m["bezel_white"], parent=root, bevel=0.01)
    add_box("island_armrest", (0.0, -0.04, floor_z + 0.35), (0.24, 0.36, 0.09), m["dash_sand"], parent=root, bevel=0.02)
    add_cyl("island_cup1", (-0.055, 0.34, floor_z + 0.305), 0.04, 0.01, m["bezel_black"], parent=root, segs=20)
    add_cyl("island_cup2", (0.055, 0.34, floor_z + 0.305), 0.04, 0.01, m["bezel_black"], parent=root, segs=20)

    add_overhead_pillars_and_doors(root, w_half, floor_z, roof_z, dash_y, m, has_sunroof=True, has_rear_ac=False, door_accent_mat=m["bezel_white"])
    add_pedals(root, driver_x, dash_y, floor_z, m)
    export_glb("interior-ioniq5.glb")


def build_stargazer_cartenz_interior():
    """
    Hyundai STARGAZER Cartenz 2025/2026 Indonesia interior (anchored to stargazer-cartenz.glb:
    cabin_cockpit X[-0.64..0.64], Z_up[0.359..1.182], Y_fwd[-0.18..1.10]).
    Signatures: Redesigned sleek low horizontal panoramic display, NEW Column Shift-by-Wire (SBW),
    wide open storage center console without mechanical shifter, ambient mood strip, roof-mounted rear AC pod.
    """
    reset_scene()
    m = build_common_palette()
    root = make_empty("interior_stargazer_root")

    w_half = 0.64
    floor_z = 0.365
    roof_z = 1.59
    dash_y = 0.82
    driver_x = 0.32

    # 1. Redesigned Sleek Low-Profile Cartenz Dashboard + Satin Silver Trim & Blue Mood Light
    add_box("sg_dash_top", (0.0, dash_y + 0.06, floor_z + 0.57), (w_half * 1.94, 0.40, 0.13), m["dash_dark"], parent=root, bevel=0.022)
    add_box("sg_dash_mid", (0.0, dash_y - 0.02, floor_z + 0.43), (w_half * 1.90, 0.28, 0.17), m["dash_mid"], parent=root, bevel=0.016)
    add_box("sg_silver_bar", (0.0, dash_y - 0.162, floor_z + 0.48), (w_half * 1.82, 0.014, 0.018), m["silver"], parent=root, bevel=0.003)
    add_box("sg_ambient", (0.0, dash_y - 0.164, floor_z + 0.458), (w_half * 1.78, 0.008, 0.008), m["ambient_cyan"], parent=root, bevel=0)
    add_box("sg_glovebox_handle", (-0.34, dash_y - 0.162, floor_z + 0.33), (0.10, 0.012, 0.020), m["silver"], parent=root, bevel=0.003)

    # 2. Integrated Wide Panoramic Dual-Screen Display (Cartenz Facelift, tilted -0.10 rad UP!)
    scr_y = dash_y - 0.08
    scr_z = floor_z + 0.705
    scr_grp = make_empty("sg_screen_grp", loc=(0.12, scr_y, scr_z), rot=(-0.10, 0, 0), parent=root)
    add_box("sg_screen_bezel", (0.0, 0.0, 0.0), (0.80, 0.024, 0.165), m["bezel_black"], parent=scr_grp, bevel=0.006)
    add_box("sg_screen_lcd", (0.0, -0.012, 0.0), (0.77, 0.005, 0.142), m["screen_bg"], parent=scr_grp, bevel=0)
    add_dual_screen_graphics(scr_grp, driver_x - 0.12, -0.05 - 0.12, m, mode="ice")

    # Center Air Vents & Digital AC Panel (-0.28 rad UP!)
    add_box("sg_center_vents", (-0.03, dash_y - 0.162, floor_z + 0.525), (0.30, 0.022, 0.048), m["bezel_black"], parent=root, bevel=0.004)
    ac_grp = make_empty("sg_ac_grp", loc=(-0.03, dash_y - 0.160, floor_z + 0.375), rot=(-0.28, 0, 0), parent=root)
    add_box("sg_ac_ctrl", (0.0, 0.0, 0.0), (0.28, 0.036, 0.092), m["bezel_black"], parent=ac_grp, bevel=0.006)
    add_box("sg_ac_ui", (0.0, -0.020, 0.005), (0.14, 0.004, 0.022), m["ui_white"], parent=ac_grp, bevel=0)

    # 3. Sculpted 4-Spoke Multifunction Steering Wheel + Cartenz NEW Column Shift-by-Wire (SBW) Stalk (-0.36 rad UP!)
    sw_y = dash_y - 0.24
    sw_z = floor_z + 0.605
    sw_grp = make_empty("steering_wheel_stargazer", loc=(driver_x, sw_y, sw_z), rot=(-0.36, 0, 0), parent=root)
    add_cyl("sg_col", (0.0, 0.11, 0.0), 0.052, 0.20, m["dash_dark"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=20)
    add_torus("sg_rim", (0.0, 0.0, 0.0), 0.172, 0.019, m["leather"], rot=(math.pi / 2, 0, 0), parent=sw_grp, major_segs=40, minor_segs=14)
    add_cyl("sg_hub", (0.0, -0.012, -0.008), 0.064, 0.040, m["leather"], rot=(math.pi / 2, 0, 0), parent=sw_grp, segs=24, bevel=0.008)
    add_box("sg_hub_accent", (0.0, -0.033, -0.008), (0.054, 0.004, 0.016), m["silver"], parent=sw_grp, bevel=0.002)
    add_box("sg_sp_l", (-0.108, 0.0, -0.004), (0.11, 0.020, 0.034), m["dash_mid"], parent=sw_grp, bevel=0.005)
    add_box("sg_sp_r", (0.108, 0.0, -0.004), (0.11, 0.020, 0.034), m["dash_mid"], parent=sw_grp, bevel=0.005)
    add_box("sg_sp_bl", (-0.048, 0.0, -0.095), (0.024, 0.018, 0.12), m["silver"], rot=(0, -0.35, 0), parent=sw_grp, bevel=0.004)
    add_box("sg_sp_br", (0.048, 0.0, -0.095), (0.024, 0.018, 0.12), m["silver"], rot=(0, 0.35, 0), parent=sw_grp, bevel=0.004)
    add_cyl("sg_sbw_stalk", (-0.09, 0.052, -0.045), 0.016, 0.105, m["silver"], rot=(0, math.pi / 2, 0.32), parent=sw_grp, segs=16)

    # 4. Clean Shifter-Free Open Storage Center Console (thanks to Column SBW!)
    add_box("sg_console_base", (0.0, 0.25, floor_z + 0.16), (0.21, 0.78, 0.30), m["dash_dark"], parent=root, bevel=0.016)
    add_box("sg_console_deck", (0.0, 0.36, floor_z + 0.315), (0.21, 0.48, 0.028), m["bezel_black"], parent=root, bevel=0.006)
    add_box("sg_armrest", (0.0, -0.02, floor_z + 0.37), (0.21, 0.32, 0.11), m["leather"], parent=root, bevel=0.018)
    add_box("sg_wireless", (0.0, 0.54, floor_z + 0.332), (0.135, 0.14, 0.010), m["rubber"], parent=root, bevel=0.002)
    add_cyl("sg_cup1", (-0.05, 0.35, floor_z + 0.332), 0.038, 0.010, m["dash_mid"], parent=root, segs=20)
    add_cyl("sg_cup2", (0.05, 0.35, floor_z + 0.332), 0.038, 0.010, m["dash_mid"], parent=root, segs=20)
    add_box("sg_epb_row", (0.0, 0.22, floor_z + 0.334), (0.14, 0.06, 0.012), m["silver"], parent=root, bevel=0.002)

    add_overhead_pillars_and_doors(root, w_half, floor_z, roof_z, dash_y, m, has_sunroof=False, has_rear_ac=True, door_accent_mat=m["dash_mid"])
    add_pedals(root, driver_x, dash_y, floor_z, m)
    export_glb("interior-stargazer-cartenz.glb")


if __name__ == "__main__":
    build_neira_interior()
    build_ioniq5_interior()
    build_stargazer_cartenz_interior()

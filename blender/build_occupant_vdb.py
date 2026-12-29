"""Rebuilds public/models/occupant-seated.glb using the exact same OpenVDB SDF engine (`carkit.py` + `vehicle.py`)
into a sleek, anatomically proportioned, modern automotive ergonomic human sculpture (clean faceless mannequin
style used by Hyundai / Porsche / BMW 3D cabin configurators — ZERO weird protruding nose, ZERO Michelin
bloated torso rings, ZERO pixelated hair/hijab seams!).

Local coordinate origin: (s=0, t=0, h=0) = hip contact point on top of the seat cushion,
facing forward (-s in carkit space -> -Z in Three.js).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import bpy
import numpy as np

import carkit as k
from carkit import smin
from vehicle import blob, finish_blob

MODELS = os.path.join(HERE, "..", "public", "models")

OCC_PALETTE = {
    "skin": ((0.76, 0.58, 0.46), 0.0, 0.52, {}),
    "shirt": ((0.16, 0.24, 0.36), 0.0, 0.76, {}),
    "pants": ((0.14, 0.16, 0.20), 0.0, 0.82, {}),
    "hair": ((0.08, 0.07, 0.07), 0.0, 0.72, {}),
    "hijab": ((0.84, 0.84, 0.86), 0.0, 0.72, {}),
    "shoes": ((0.06, 0.06, 0.07), 0.0, 0.58, {}),
}


def capsule(g, a, b, r):
    """Exact 3D signed distance to a smooth rounded capsule from point a to point b with radius r."""
    ax, ay, az = a
    bx, by, bz = b
    abx, aby, abz = bx - ax, by - ay, bz - az
    ab2 = max(1e-8, abx * abx + aby * aby + abz * abz)
    pax, pay, paz = g[0] - ax, g[1] - ay, g[2] - az
    t = np.clip((pax * abx + pay * aby + paz * abz) / ab2, 0.0, 1.0)
    dx = pax - abx * t
    dy = pay - aby * t
    dz = paz - abz * t
    return np.sqrt(dx * dx + dy * dy + dz * dz) - r


def ellipsoid(g, c, rx, ry, rz):
    qx = (g[0] - c[0]) / rx
    qy = (g[1] - c[1]) / ry
    qz = (g[2] - c[2]) / rz
    k0 = np.sqrt(qx * qx + qy * qy + qz * qz)
    k1 = np.sqrt((qx / rx) ** 2 + (qy / ry) ** 2 + (qz / rz) ** 2)
    return np.where(k1 > 1e-8, k0 * (k0 - 1.0) / k1, -min(rx, ry, rz))


def build_ergonomic_occupant():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    k.PALETTE.update(OCC_PALETTE)
    root = k.add_empty("occupant_root")

    # 1. SLEEK ORGANIC TORSO (smooth tapered ergonomic chest, waist, shoulders & hips — zero Michelin rings!)
    def torso_fn(g):
        pelvis = ellipsoid(g, (0.04, 0.0, 0.075), 0.105, 0.150, 0.082)
        waist = capsule(g, (0.045, 0.0, 0.11), (0.075, 0.0, 0.36), 0.098)
        chest = ellipsoid(g, (0.080, 0.0, 0.39), 0.108, 0.172, 0.140)
        sh_l = ellipsoid(g, (0.090, -0.170, 0.455), 0.068, 0.072, 0.064)
        sh_r = ellipsoid(g, (0.090, 0.170, 0.455), 0.068, 0.072, 0.064)
        collar = capsule(g, (0.095, 0.0, 0.47), (0.090, 0.0, 0.54), 0.056)
        body = smin(smin(pelvis, waist, 0.055), chest, 0.065)
        body = smin(body, np.minimum(sh_l, sh_r), 0.045)
        return smin(body, collar, 0.032)

    me, n = blob(torso_fn, (-0.12, -0.26, -0.02), (0.24, 0.26, 0.58), 0.008, 4200)
    k.add_object("occ_torso", finish_blob(me, n, ["shirt"]), root)

    # 2. CLEAN ANATOMICAL NECK & SMOOTH FACELESS HEAD (sleek automotive design mannequin — NO creepy oval nose!)
    def head_fn(g):
        neck = capsule(g, (0.092, 0.0, 0.51), (0.085, 0.0, 0.61), 0.046)
        cranium = ellipsoid(g, (0.078, 0.0, 0.685), 0.095, 0.078, 0.108)
        jaw = ellipsoid(g, (0.052, 0.0, 0.635), 0.070, 0.058, 0.062)
        return smin(neck, smin(cranium, jaw, 0.032), 0.028)

    me, n = blob(head_fn, (-0.05, -0.11, 0.49), (0.20, 0.11, 0.82), 0.006, 2200)
    k.add_object("occ_head", finish_blob(me, n, ["skin"]), root)

    # 3. CLEAN SMOOTH HAIR CAP (replaces pixelated vertex mask!)
    def hair_fn(g):
        cap = ellipsoid(g, (0.086, 0.0, 0.708), 0.098, 0.082, 0.096)
        # Clean diagonal cut leaving face area (-s, lower h) smooth and open
        face_cut = -(g[0] - 0.055 + 0.35 * (g[2] - 0.68))
        return np.maximum(cap, face_cut)

    me, n = blob(hair_fn, (-0.04, -0.11, 0.60), (0.21, 0.11, 0.83), 0.006, 1600)
    k.add_object("occ_hair", finish_blob(me, n, ["hair"]), root)

    # 4. CLEAN SMOOTH DRAPED HIJAB SHELL (smooth fabric drape around head & neck — zero jagged stair pixels!)
    def hijab_fn(g):
        hood = ellipsoid(g, (0.084, 0.0, 0.692), 0.104, 0.089, 0.114)
        drape = capsule(g, (0.088, 0.0, 0.61), (0.085, 0.0, 0.49), 0.078)
        shell = smin(hood, drape, 0.035)
        # Clean smooth oval face opening facing forward (-s)
        face_open = ellipsoid(g, (-0.010, 0.0, 0.672), 0.068, 0.064, 0.076)
        return np.maximum(shell, -face_open)

    me, n = blob(hijab_fn, (-0.05, -0.12, 0.45), (0.22, 0.12, 0.84), 0.0065, 2200)
    k.add_object("occ_hijab", finish_blob(me, n, ["hijab"]), root)

    # 5. SEATED LEGS & SHOES (smooth natural thighs resting on cushion + calves down to floor)
    def legs_fn(g):
        parts = []
        for sg in (-1.0, 1.0):
            thigh = capsule(g, (0.02, sg * 0.095, 0.065), (-0.31, sg * 0.105, 0.082), 0.066)
            calf = capsule(g, (-0.31, sg * 0.105, 0.072), (-0.35, sg * 0.105, -0.275), 0.048)
            parts.append(smin(thigh, calf, 0.032))
        return np.minimum(parts[0], parts[1])

    me, n = blob(legs_fn, (-0.44, -0.20, -0.32), (0.14, 0.20, 0.18), 0.008, 3200)
    k.add_object("occ_legs", finish_blob(me, n, ["pants"]), root)

    def shoes_fn(g):
        s_l = capsule(g, (-0.34, -0.105, -0.295), (-0.46, -0.105, -0.305), 0.036)
        s_r = capsule(g, (-0.34, 0.105, -0.295), (-0.46, 0.105, -0.305), 0.036)
        return np.minimum(s_l, s_r)

    me, n = blob(shoes_fn, (-0.52, -0.18, -0.36), (-0.28, 0.18, -0.24), 0.007, 1200)
    k.add_object("occ_shoes", finish_blob(me, n, ["shoes"]), root)

    # 6. DRIVER ARMS (reaching cleanly to 9 & 3 o'clock on steering wheel)
    def driver_arms_fn(g):
        parts = []
        for sg in (-1.0, 1.0):
            upper = capsule(g, (0.090, sg * 0.178, 0.445), (-0.085, sg * 0.205, 0.275), 0.044)
            fore = capsule(g, (-0.085, sg * 0.205, 0.275), (-0.305, sg * 0.165, 0.345), 0.035)
            parts.append(smin(upper, fore, 0.024))
        return np.minimum(parts[0], parts[1])

    me, n = blob(driver_arms_fn, (-0.38, -0.27, 0.20), (0.16, 0.27, 0.51), 0.0075, 2800)
    k.add_object("occ_arms_driver", finish_blob(me, n, ["shirt"]), root)

    # 7. PASSENGER ARMS (relaxed gracefully down to lap/armrest)
    def pass_arms_fn(g):
        parts = []
        for sg in (-1.0, 1.0):
            upper = capsule(g, (0.090, sg * 0.178, 0.445), (0.045, sg * 0.200, 0.235), 0.044)
            fore = capsule(g, (0.045, sg * 0.200, 0.235), (-0.165, sg * 0.125, 0.150), 0.034)
            parts.append(smin(upper, fore, 0.024))
        return np.minimum(parts[0], parts[1])

    me, n = blob(pass_arms_fn, (-0.24, -0.27, 0.10), (0.16, 0.27, 0.51), 0.0075, 2800)
    k.add_object("occ_arms_passenger", finish_blob(me, n, ["shirt"]), root)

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
    print(f"Built sleek OpenVDB occupant-seated.glb ({os.path.getsize(out_path) // 1024} KB)")


if __name__ == "__main__":
    build_ergonomic_occupant()

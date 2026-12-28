"""Builds the simulator's vehicles.

blender --background --python build_vehicles.py -- <vehicle|all> --export
Options: --render DIR [--views f34,side,...] [--no-body] [--body-only] [--stats] [--profile]
"""

import importlib
import math
import os
import sys
import time

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import carkit as k  # noqa: E402
import vehicle  # noqa: E402

CARS = {"neira-ev": "neira", "ioniq5": "ioniq5", "stargazer-cartenz": "stargazer"}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build(car_id, body_only=False):
    mod = importlib.import_module(CARS[car_id])
    t = time.time()
    c = vehicle.Car(mod.spec())
    print("shell", round(time.time() - t, 1), "s", len(c.shell.polygons))
    if not body_only:
        mod.details(c)
    root = k.add_empty(car_id)
    c.root = root
    c.emit(root)
    if not body_only and hasattr(mod, "assemble"):
        mod.assemble(c, root)
    tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
    print(car_id, "objects", len(bpy.data.objects), "tris", tris, round(time.time() - t, 1), "s")
    if "--stats" in sys.argv:
        rows = sorted(((len(o.data.polygons), o.name) for o in bpy.data.objects if o.type == "MESH"), reverse=True)
        print("  ".join(f"{n}:{x}" for x, n in rows[:30]))
    return c, root


def studio():
    import mathutils

    sc = bpy.context.scene
    bpy.ops.preferences.addon_enable(module="cycles")
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "OPTIX"
    pr.refresh_devices()
    for d in pr.devices:
        d.use = d.type == "OPTIX"
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 28
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.75, 0.75, 0.76, 1)
    bg.inputs[1].default_value = 0.55
    for loc, size, e in (((0, 0, 6), (7, 3), 260), ((-6, 0, 2.6), (7, 1.2), 130), ((6, 0, 2.6), (7, 1.2), 130),
                         ((0, 7, 3), (5, 1.5), 110), ((0, -7, 3), (5, 1.5), 110)):
        li = bpy.data.lights.new("a", "AREA")
        li.shape, li.size, li.size_y, li.energy = "RECTANGLE", *size, e
        o = bpy.data.objects.new("studio_light", li)
        o.location = loc
        o.rotation_euler = (mathutils.Vector((0, 0, 0.6)) - o.location).to_track_quat("-Z", "Y").to_euler()
        if abs(loc[0]) == 6:
            o.rotation_euler.z += math.pi / 2 * 0
        sc.collection.objects.link(o)
    fl = bpy.data.meshes.new("floor")
    fl.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new("studio_floor")
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0.55, 0.54, 0.52, 1)
    b.inputs["Roughness"].default_value = 0.6
    fl.materials.append(m)
    sc.collection.objects.link(bpy.data.objects.new("studio_floor", fl))


VIEWS = {
    "f34": ((-4.3, 5.2, 1.55), (0, 0.05, 0.72), 50),
    "r34": ((-4.3, -5.2, 1.7), (0, -0.05, 0.75), 50),
    "side": ((-14, 0, 1.1), (0, 0, 0.85), 100),
    "front": ((0, 12, 1.1), (0, 0, 0.85), 135),
    "rear": ((0, -12, 1.2), (0, 0, 0.85), 135),
    "top": ((-0.01, 0, 14), (0, 0, 0.8), 95),
    "nose": ((-1.9, 4.2, 1.15), (-0.35, 1.9, 0.70), 50),
    "tail": ((-2.0, -4.3, 1.35), (-0.35, -1.9, 0.90), 50),
    "seats": ((-3.4, -2.6, 2.4), (0, -0.1, 0.62), 50),
    "cabin": ((-1.6, 2.6, 2.7), (0, 0, 0.7), 40),
}


def render(folder, names, res=(960, 600)):
    import mathutils

    sc = bpy.context.scene
    cam = bpy.data.objects.new("studio_cam", bpy.data.cameras.new("c"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = res
    os.makedirs(folder, exist_ok=True)
    for n in names:
        loc, tgt, lens = VIEWS[n]
        cam.location = loc
        cam.data.lens = lens
        cam.rotation_euler = (mathutils.Vector(tgt) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(folder, n + ".png")
        bpy.ops.render.render(write_still=True)


def sheet(folder, names, cols):
    """Paste the renders into one contact sheet."""
    import numpy as np

    ims = []
    for n in names:
        im = bpy.data.images.load(os.path.join(folder, n + ".png"), check_existing=False)
        a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
        im.pixels.foreach_get(a)
        ims.append(a.reshape(im.size[1], im.size[0], 4))
    while len(ims) % cols:
        ims.append(np.ones_like(ims[0]))
    rows = [np.concatenate(ims[i : i + cols], 1) for i in range(0, len(ims), cols)]
    full = np.concatenate(rows[::-1], 0)
    out = bpy.data.images.new("sheet", full.shape[1], full.shape[0])
    out.pixels.foreach_set(full.ravel())
    out.filepath_raw = os.path.join(folder, "sheet.png")
    out.file_format = "PNG"
    out.save()


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    ids = list(CARS) if args[0] == "all" else [args[0]]
    for cid in ids:
        reset()
        if "--profile" in args:
            import cProfile

            import pstats

            cProfile.run("build(cid)", "profile.out")
            pstats.Stats("profile.out").sort_stats("tottime").print_stats(14)
        else:
            build(cid, "--body-only" in args)
        if "--export" in args:
            import export

            export.save(cid)
        if "--render" in args:
            folder = os.path.join(args[args.index("--render") + 1], cid)
            names = args[args.index("--views") + 1].split(",") if "--views" in args else ["f34", "r34", "side", "front", "rear", "top"]
            if "--no-body" in args:
                for o in list(bpy.data.objects):
                    if o.name.startswith(("body", "gate")):
                        bpy.data.objects.remove(o)
            studio()
            render(folder, names)
            sheet(folder, names, 2 if len(names) > 1 else 1)

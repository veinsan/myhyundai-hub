"""Saves <vehicle>.blend next to this script and a compact GLB in public/models/.

The GLB is quantised (KHR_mesh_quantization), which three.js reads without any extra decoder:
16-bit positions everywhere, 16-bit normals on reflective materials and 8-bit on the rest.
"""

import json
import os
import struct

import bpy
import numpy as np

import carkit as k
import common as C

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(HERE, "..", "public", "models")
SHINY = {"paint", "gloss_black", "glass", "silver", "chrome"}


def _join(prefix, name, parent):
    """Merge <prefix>* parts so each material costs one draw call."""
    obs = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith(prefix)]
    ob = bpy.data.objects.new(name, C.merge([o.data for o in obs]))
    ob.location = obs[0].location
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    for o in obs:
        bpy.data.objects.remove(o)


def save(car_id):
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, car_id + ".blend"), compress=True)
    root = bpy.data.objects[car_id]
    _join("body_", "body", root)
    _join("tailgate_", "gate", bpy.data.objects["tailgate"])
    os.makedirs(MODELS, exist_ok=True)
    path = os.path.join(MODELS, car_id + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_texcoords=False,
                              export_normals=True, export_animations=False, export_cameras=False, export_lights=False,
                              export_materials="EXPORT", export_apply=False, export_skins=False, export_morph=False)
    before = os.path.getsize(path)
    calls = quantise(path)
    print(car_id, "glb", before // 1024, "->", os.path.getsize(path) // 1024, "KB,", calls, "draw calls")


def quantise(path):
    raw = open(path, "rb").read()
    n = struct.unpack("<I", raw[12:16])[0]
    g = json.loads(raw[20 : 20 + n])
    blob = raw[28 + n :]
    kinds = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}

    def read(i):
        a = g["accessors"][i]
        v = g["bufferViews"][a["bufferView"]]
        w = {"SCALAR": 1, "VEC3": 3}[a["type"]]
        off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(blob, kinds[a["componentType"]], a["count"] * w, off).reshape(-1, w)

    out, views, accs = bytearray(), [], []

    def put(arr, comp, kind, target, stride=None, **extra):
        while len(out) % 4:
            out.append(0)
        view = dict(buffer=0, byteOffset=len(out), byteLength=arr.nbytes, target=target)
        if stride:
            view["byteStride"] = stride
        views.append(view)
        out.extend(arr.tobytes())
        accs.append(dict(bufferView=len(views) - 1, componentType=comp, count=len(arr), type=kind, **extra))
        return len(accs) - 1

    fit, calls = [], 0
    for me in g["meshes"]:
        pos = [read(p["attributes"]["POSITION"]) for p in me["primitives"]]
        lo, hi = np.min([p.min(0) for p in pos], 0), np.max([p.max(0) for p in pos], 0)
        mid, scale = (lo + hi) / 2, float((hi - lo).max() / 2)
        fit.append((mid, scale))
        for p, co in zip(me["primitives"], pos):
            calls += 1
            nr = read(p["attributes"]["NORMAL"])
            q = np.zeros((len(co), 4), np.int16)
            q[:, :3] = np.round((co - mid) / scale * 32767)
            at = {"POSITION": put(q, 5122, "VEC3", 34962, 8, normalized=True,
                                  min=q[:, :3].min(0).tolist(), max=q[:, :3].max(0).tolist())}
            wide = g["materials"][p["material"]]["name"] in SHINY
            m = np.zeros((len(co), 4), np.int16 if wide else np.int8)
            m[:, :3] = np.round(np.clip(nr, -1, 1) * (32767 if wide else 127))
            at["NORMAL"] = put(m, 5122 if wide else 5120, "VEC3", 34962, 8 if wide else 4, normalized=True)
            ix = read(p["indices"]).ravel()
            small = len(co) < 65535
            p["attributes"] = at
            p["indices"] = put(ix.astype(np.uint16 if small else np.uint32), 5123 if small else 5125, "SCALAR", 34963)
    # the de-quantising scale lives on a child node, so named nodes stay free to animate
    for node in list(g["nodes"]):
        if "mesh" in node:
            mid, scale = fit[node["mesh"]]
            g["nodes"].append(dict(name=node["name"] + "_mesh", mesh=node.pop("mesh"), translation=mid.tolist(), scale=[scale] * 3))
            node.setdefault("children", []).append(len(g["nodes"]) - 1)
    g["accessors"], g["bufferViews"], g["buffers"] = accs, views, [dict(byteLength=len(out))]
    for key in ("extensionsUsed", "extensionsRequired"):
        g[key] = sorted(set(g.get(key, [])) | {"KHR_mesh_quantization"})
    while len(out) % 4:
        out.append(0)
    js = json.dumps(g, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(out)))
        f.write(struct.pack("<I4s", len(js), b"JSON") + js)
        f.write(struct.pack("<I4s", len(out), b"BIN\0") + out)
    return calls

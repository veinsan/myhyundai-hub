/**
 * Checks the Blender-built GLB files against the published dimensions in src/data/vehicles.ts
 * and against the node names the simulator animates.
 */
import { readFileSync } from "node:fs";
import { VEHICLES } from "../src/data/vehicles.ts";

type Vec3 = [number, number, number];
interface GltfNode {
  name: string;
  mesh?: number;
  children?: number[];
  translation?: Vec3;
  scale?: Vec3;
}
interface Gltf {
  nodes: GltfNode[];
  meshes: { primitives: { attributes: { POSITION: number }; material: number }[] }[];
  materials: { name: string }[];
  accessors: { bufferView: number; count: number }[];
  bufferViews: { byteOffset: number; byteStride: number }[];
  images?: unknown[];
  extensionsRequired?: string[];
}

const MM_TOLERANCE = 20;
const MAX_FILE_KB = 4096;

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`Model verification failed: ${message}`);
}

function readGlb(path: string): { gltf: Gltf; bin: DataView; kb: number } {
  const file = readFileSync(path);
  assert(file.toString("latin1", 0, 4) === "glTF", `${path} is not a GLB file`);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString("utf8", 20, 20 + jsonLength)) as Gltf;
  const start = 28 + jsonLength;
  return { gltf, bin: new DataView(file.buffer, file.byteOffset + start, file.length - start), kb: file.length / 1024 };
}

/** Vertices of a named, unrotated top-level part, in metres. */
function partVertices(gltf: Gltf, bin: DataView, name: string): Vec3[] {
  const node = gltf.nodes.find((n) => n.name === name);
  assert(node !== undefined, `node "${name}" is missing`);
  const child = gltf.nodes[node!.children![0]];
  const offset = child.translation ?? [0, 0, 0];
  const base = node!.translation ?? [0, 0, 0];
  const scale = child.scale ?? [1, 1, 1];
  const out: Vec3[] = [];
  for (const primitive of gltf.meshes[child.mesh!].primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    const view = gltf.bufferViews[accessor.bufferView];
    for (let i = 0; i < accessor.count; i++) {
      const at = view.byteOffset + i * view.byteStride;
      out.push([0, 1, 2].map((k) => (bin.getInt16(at + k * 2, true) / 32767) * scale[k] + offset[k] + base[k]) as Vec3);
    }
  }
  return out;
}

const report: Record<string, string> = {};

for (const vehicle of VEHICLES) {
  const profile = vehicle.cabin3D;
  if (!profile) continue;
  const { gltf, bin, kb } = readGlb(`public${profile.modelUrl}`);
  const spec = vehicle.dimensionsMm;
  const near = (label: string, actualMm: number, expectedMm: number) =>
    assert(
      Math.abs(actualMm - expectedMm) <= MM_TOLERANCE,
      `${vehicle.id} ${label} is ${actualMm.toFixed(0)} mm, expected ${expectedMm} mm`
    );

  const body = partVertices(gltf, bin, "body");
  const tail = body.reduce((a, v) => Math.max(a, v[2]), -Infinity);
  const nose = body.reduce((a, v) => Math.min(a, v[2]), Infinity);
  const length = (tail - nose) * 1000;
  // door mirrors sit ahead of the B-pillar, so the published width is read behind it
  const width = body.filter((v) => v[2] > 0).reduce((a, v) => Math.max(a, Math.abs(v[0])), 0) * 2000;
  const height = body.reduce((a, v) => Math.max(a, v[1]), 0) * 1000;
  const wheelZ = (name: string) => gltf.nodes.find((n) => n.name === name)?.translation?.[2] ?? NaN;
  const wheelbase = (wheelZ("wheel_rear_right") - wheelZ("wheel_front_right")) * 1000;

  near("length", length, spec.length);
  near("width", width, spec.width);
  near("height", height, spec.height);
  near("wheelbase", wheelbase, spec.wheelbase);

  const names = new Set(gltf.nodes.map((n) => n.name));
  const rows = profile.rows === 3 ? ["row2", "row3"] : ["row2"];
  for (const node of ["body", "tailgate", ...rows.flatMap((r) => [`${r}_back`, `${r}_base`])]) {
    assert(names.has(node), `${vehicle.id} is missing node "${node}"`);
  }
  assert(gltf.materials.some((m) => m.name === "paint"), `${vehicle.id} has no "paint" material`);
  // the site CSP blocks blob: fetches, so models must not embed textures or need a decoder
  assert(!gltf.images?.length, `${vehicle.id} embeds textures`);
  assert(
    (gltf.extensionsRequired ?? []).every((e) => e === "KHR_mesh_quantization"),
    `${vehicle.id} needs an extra decoder: ${gltf.extensionsRequired}`
  );
  assert(kb <= MAX_FILE_KB, `${vehicle.id} is ${kb.toFixed(0)} KB, limit is ${MAX_FILE_KB} KB`);
  report[vehicle.id] = `${length.toFixed(0)} x ${width.toFixed(0)} x ${height.toFixed(0)} mm, wheelbase ${wheelbase.toFixed(0)} mm, ${kb.toFixed(0)} KB`;
}

console.log("ALL MODEL VERIFICATIONS PASSED:", report);

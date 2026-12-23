import { Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Height } from "./ground.ts";
import type { City } from "./types.ts";

const LEAF = ["#b3bd8e", "#a7b382", "#bdc398", "#9fae80"];

/** A crumpled paper ball. Every copy of a corner moves the same way, so the faces stay joined. */
function ball(x: number, y: number, z: number, r: number, seed: number) {
  const g = new IcosahedronGeometry(r, 1), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 100) / 100);
    const n = Math.sin(a * 12.9 + b * 78.2 + c * 37.7 + seed) * 43758.5;
    const k = 0.86 + (n - Math.floor(n)) * 0.28;
    p.setXYZ(i, x + p.getX(i) * k, y + p.getY(i) * k * 0.92, z + p.getZ(i) * k);
  }
  g.computeVertexNormals(); // corners are not shared, so this shades each face flat
  return g;
}

let shared: { crown: ReturnType<typeof mergeGeometries>; trunk: CylinderGeometry; leaves: MeshLambertMaterial; trunks: MeshLambertMaterial } | undefined;
function parts() {
  return (shared ??= {
    crown: mergeGeometries([ball(0, 4.9, 0, 1.95, 1), ball(1.05, 4.1, 0.5, 1.35, 2), ball(-0.95, 4.2, -0.55, 1.4, 3)]),
    trunk: new CylinderGeometry(0.12, 0.2, 4.4, 6).translate(0, 1.9, 0),
    leaves: new MeshLambertMaterial(),
    trunks: new MeshLambertMaterial({ color: "#a08c72", flatShading: true }),
  });
}

/** Folded-paper street trees, about 7 m tall: a trunk and three lumps of leaf. */
export function trees(city: City, height: Height): Group {
  const { crown, trunk, leaves: leafMat, trunks: trunkMat } = parts();
  const leaves = new InstancedMesh(crown, leafMat, city.trees.length);
  const trunks = new InstancedMesh(trunk, trunkMat, city.trees.length);
  city.trees.forEach(([x, y], i) => {
    const k = 0.85 + ((i * 0.618) % 1) * 0.4, turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), i * 2.4);
    const m = new Matrix4().compose(new Vector3(x, height(x, y), -y), turn, new Vector3(k, k * (0.95 + ((i * 0.37) % 1) * 0.2), k));
    leaves.setMatrixAt(i, m);
    trunks.setMatrixAt(i, m);
    leaves.setColorAt(i, new Color(LEAF[i % LEAF.length]));
  });
  for (const m of [leaves, trunks]) m.castShadow = m.receiveShadow = true;
  return new Group().add(leaves, trunks);
}

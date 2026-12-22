import { CircleGeometry, Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Height } from "./ground.ts";
import type { City } from "./types.ts";

/** Card trees: two discs slotted together. */
export function trees(city: City, height: Height) {
  const disc = (a: number): BufferGeometry => new CircleGeometry(2.6, 18).scale(1, 1.15, 1).translate(0, 4.6, 0).rotateY(a);
  const g = mergeGeometries([disc(0.4), disc(0.4 + Math.PI / 2)]);
  const m = new InstancedMesh(g, new MeshBasicMaterial({ side: DoubleSide }), city.trees.length);
  city.trees.forEach(([x, y], i) => {
    const k = 0.8 + ((i * 0.618) % 1) * 0.5;
    m.setMatrixAt(i, new Matrix4().makeRotationY(i * 2.4).scale(new Vector3(k, k, k)).setPosition(x, height(x, y), -y));
    m.setColorAt(i, new Color(["#bfc59c", "#b1bb8e", "#cbcda6"][i % 3]));
  });
  m.castShadow = true;
  return m;
}

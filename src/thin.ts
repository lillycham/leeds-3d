// Draws less without a change that shows. All the still card is cut into blocks on a grid, so what is behind the camera is not drawn.
// In each block the large faces come first, so a block that is far away can stop before the parts that are smaller than a pixel.
import { Box3, BufferAttribute, BufferGeometry, Group, LineSegments, type Material, Mesh, type Object3D, type OrthographicCamera, type PerspectiveCamera, Sphere } from "three";

const BLOCK = 96; // m
/** Faces smaller than this many screen pixels across are left out. */
const PIXELS = 1;
/** The same for their shadows, in steps of the shadow map. */
const TEXELS = 2;
/** Sizes go into steps of half an octave, from 1/128 m up. */
const STEPS = 28, step = (size: number) => Math.max(0, Math.min(STEPS - 1, Math.floor(2 * Math.log2(size)) + 14));

type Part = Mesh | LineSegments;
type Block = { part: Part; box: Box3; /** How many points to draw to have all the faces of at least each size. */ ends: number[] };

const still = (o: Object3D): o is Part => (o instanceof Mesh || o instanceof LineSegments) && !("isInstancedMesh" in o) && !Array.isArray(o.material) && o.visible && o.matrix.equals(o.matrixWorld) && o.position.lengthSq() === 0 && o.quaternion.w === 1;

/** Takes the parts with one of these materials out of the groups, but not those further down, which may move or hide. Returns them in blocks. */
export function thin(groups: Object3D[], materials: Material[]) {
  const piles = new Map<string, Part[]>();
  for (const g of groups) for (const o of [...g.children]) {
    if (!still(o) || !materials.includes(o.material as Material)) continue;
    const key = [o.type, (o.material as Material).uuid, o.castShadow, o.receiveShadow, Object.keys(o.geometry.attributes)].join();
    const pile = piles.get(key);
    if (pile) pile.push(o); else piles.set(key, [o]);
    g.remove(o);
  }
  const blocks = [...piles.values()].flatMap(cut);
  return {
    group: new Group().add(...blocks.map((b) => b.part)),
    /** Call before each frame, with the height of the canvas in pixels. */
    update(camera: PerspectiveCamera, height: number) {
      const metre = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height; // that a pixel covers, for each metre away
      for (const { part, box, ends } of blocks) {
        const n = ends[step(Math.max(1e-6, box.distanceToPoint(camera.position) * metre * PIXELS))];
        part.visible = n > 0;
        part.geometry.setDrawRange(0, n);
      }
    },
  };
}

function cut(pile: Part[]): Block[] {
  const corners = pile[0] instanceof Mesh ? 3 : 2, geometries = pile.map((p) => (p.geometry.index ? p.geometry.toNonIndexed() : p.geometry) as BufferGeometry);
  // Which block and which size each face has. Then a count, so that the faces can go straight to their places.
  const counts = new Map<number, Int32Array>(), where = geometries.map((g) => {
    const p = g.getAttribute("position").array, n = p.length / (3 * corners), cell = new Int32Array(n), size = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const o = i * 3 * corners, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2];
      let x = p[o] + p[o + 3], z = p[o + 2] + p[o + 5], s: number;
      if (corners === 3) {
        const bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
        s = Math.sqrt(Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2);
        x += p[o + 6]; z += p[o + 8];
      } else s = Math.hypot(ax, ay, az) / 3; // a line shorter than three pixels or so is only a dot
      cell[i] = Math.floor(x / corners / BLOCK) * 1000 + Math.floor(z / corners / BLOCK);
      size[i] = step(Math.max(1e-6, s));
      let c = counts.get(cell[i]);
      if (!c) counts.set(cell[i], (c = new Int32Array(STEPS)));
      c[size[i]]++;
    }
    return { cell, size };
  });
  // One byte is enough for a colour or a direction, and saves half the memory.
  const names = Object.keys(geometries[0].attributes), room = (n: string, l: number) => (n === "normal" ? new Int8Array(l) : n === "color" ? new Uint8Array(l) : new Float32Array(l)), scale = names.map((n) => (n === "normal" ? 127 : n === "color" ? 255 : 0));
  const made = new Map<number, { arrays: ReturnType<typeof room>[]; next: Int32Array; ends: number[] }>();
  for (const [cell, c] of counts) {
    const next = new Int32Array(STEPS), ends = new Array<number>(STEPS);
    let total = 0;
    for (let k = STEPS - 1; k >= 0; k--) { next[k] = total; total += c[k]; ends[k] = total * corners; }
    made.set(cell, { arrays: names.map((n) => room(n, total * corners * 3)), next, ends });
  }
  geometries.forEach((g, j) => {
    const from = names.map((n) => g.getAttribute(n).array), { cell, size } = where[j], w = corners * 3;
    for (let i = 0; i < cell.length; i++) {
      const m = made.get(cell[i])!, to = m.next[size[i]]++ * w;
      for (let a = 0; a < from.length; a++) for (let k = 0; k < w; k++) { const v = from[a][i * w + k]; m.arrays[a][to + k] = scale[a] ? Math.round(v * scale[a]) : v; }
    }
    g.dispose();
  });
  return [...made.values()].map(({ arrays, ends }) => {
    const g = new BufferGeometry();
    names.forEach((n, a) => g.setAttribute(n, new BufferAttribute(arrays[a], 3, scale[a] > 0)));
    const box = new Box3().setFromBufferAttribute(g.getAttribute("position") as BufferAttribute);
    g.boundingBox = box;
    g.boundingSphere = box.getBoundingSphere(new Sphere());
    const like = pile[0], part = like instanceof Mesh ? new Mesh(g, like.material) : new LineSegments(g, like.material);
    part.castShadow = like.castShadow; part.receiveShadow = like.receiveShadow;
    if (part.castShadow) {
      let n = 0;
      part.onBeforeShadow = (_r, _o, _c, light) => { const { right, left } = light as OrthographicCamera; n = g.drawRange.count; g.setDrawRange(0, ends[step(((right - left) / 4096) * TEXELS)]); };
      part.onAfterShadow = () => g.setDrawRange(0, n);
    }
    return { part, box, ends };
  });
}

import { BufferAttribute, type BufferGeometry, Group, Mesh, MeshLambertMaterial, ShapeGeometry } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { INK } from "../paper.ts";
import type { Height } from "./ground.ts";
import { inRing } from "../move/walls.ts";
import type { City, Pt } from "./types.ts";

const nameMat = new MeshLambertMaterial({ color: INK, transparent: true, opacity: 0.78, depthWrite: false });

/** One name per street, laid on the ground along its longest straight run, if it fits and is not in a room. */
export function names(city: City, font: Font, height: Height, skip: string[] = [], rooms: Pt[][] = []): Group {
  const best = new Map<string, { a: Pt; b: Pt; l: number; w: number }>();
  for (const s of city.streets) {
    if (!s.name || skip.includes(s.name)) continue;
    for (let i = 1; i < s.line.length; i++) {
      const a = s.line[i - 1], b = s.line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > (best.get(s.name)?.l ?? 0)) best.set(s.name, { a, b, l, w: s.w });
    }
  }
  const [x0, y0, x1, y1] = city.board, out: BufferGeometry[] = [];
  for (const [name, { a, b, l, w }] of best) {
    let size = Math.min(3.6, w * 0.45);
    let g = new ShapeGeometry(font.generateShapes(name, size), 5);
    g.computeBoundingBox();
    const long = g.boundingBox!.max.x;
    if (long > l * 0.95) { // shrink to fit, but not to nothing
      const k = (l * 0.95) / long;
      size *= k;
      if (size < 0.5) continue;
      g = new ShapeGeometry(font.generateShapes(name, size), 5);
      g.computeBoundingBox();
    }
    let t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (t > Math.PI / 2 || t <= -Math.PI / 2) t += Math.PI;
    const c = Math.cos(t), s = Math.sin(t), mx = g.boundingBox!.max.x / 2, my = size * 0.32;
    const p = g.getAttribute("position"), n = new Float32Array(p.count * 3);
    let inside = true;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) - mx, v = p.getY(i) - my;
      const x = (a[0] + b[0]) / 2 + u * c - v * s, y = (a[1] + b[1]) / 2 + u * s + v * c;
      inside &&= x > x0 && x < x1 && y > y0 && y < y1;
      p.setXYZ(i, x, height(x, y) + 0.04, -y);
      n[i * 3 + 1] = 1;
    }
    if (!inside || rooms.some((r) => inRing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r))) continue;
    g.setAttribute("normal", new BufferAttribute(n, 3));
    out.push(g);
  }
  if (!out.length) return new Group();
  const mesh = new Mesh(mergeGeometries(out), nameMat);
  mesh.receiveShadow = true;
  return new Group().add(mesh);
}

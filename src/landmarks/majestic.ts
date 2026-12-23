// The Majestic, City Square, 1922: a cinema by Pascal Stienlet and J. C. Maxwell, faced with "Marmo", a white terracotta made in Leeds. Channel 4 moved in in 2021,
// under a round roof of glass by DLA Architecture that replaced the one lost in a fire in 2014.
// From the listing and photographs: a curved front of banded blocks, round-headed windows with keystones between narrow ones, garlands, a vase balustrade, and round windows,
// urns and statues over it. The plan comes from the map, the heights of the parapet and the two glass storeys from the lidar. Guessed: the height of each part and the door.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, disc, face, oblong, outline, type P2, Path, turned, wall, words } from "./kit.ts";

const col = { stone: new Color("#e6dcc4"), trim: new Color("#f0e8d4"), shade: new Color("#cfc3a8"), pane: new Color("#87908c"), glass: new Color("#a4b5b3"), fin: new Color("#8a897f"), roof: new Color("#c9c7bc"), door: new Color("#5b5148") };
const FOOT = 6.6, BAND = 12.4, CORNICE = 18.2, TOP = 20.6, ONE = 28, TWO = 32;

export function majestic(b: Building, _height: Height, roman: Font): Landmark {
  const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() }, ring = b.polys[0][0], from = ring.reduce((k, p, i) => (p[0] < ring[k][0] ? i : k), 0), r = [...ring.slice(from), ...ring.slice(0, from)];
  /** From the end on Wellington Street, round the curve, to the end on Quebec Street. The rest is against other buildings. */
  const first = r.findIndex((p) => Math.hypot(p[0] + 529, p[1] + 135.2) < 0.5), turned0 = [...r.slice(first), ...r.slice(0, first)], last = turned0.findIndex((p) => Math.hypot(p[0] + 510, p[1] + 88.2) < 0.5), front = new Path(turned0.slice(0, last + 1)), behind = turned0.slice(last).concat([turned0[0]]);

  // --- The curved front, in bays of about 3.4 m, cut where the line bends.
  const mid = front.length * 0.5, bays = Math.round(front.length / 3.5), wide = front.length / bays;
  for (let k = 0; k < bays; k++) {
    const s0 = k * wide, f = front.wall(s0, s0 + wide, 0), w = f.w / 2, round = k % 2 === (bays >> 1) % 2, middle = Math.abs(s0 + wide / 2 - mid) < 5.4;
    const hole: P2[] = round ? arch(0, 0.95, 13.1, 15.9, 10) : oblong(-0.5, 13.1, 0.5, 16.2), low = middle ? oblong(-1.4, FOOT + 0.4, 1.4, 11.5) : round ? arch(0, 1.1, 9.2, 10.7, 8) : oblong(-0.55, 9.2, 0.55, 11.3);
    face(m.card, f, oblong(-w, FOOT, w, TOP), [hole, low], 0, col.stone);
    for (const h of [hole, low]) { h.forEach((a, i) => { const c = h[(i + 1) % h.length], q = [at(f, ...a, 0), at(f, ...c, 0), at(f, ...c, -0.4), at(f, ...a, -0.4)]; m.card.tri(q[0], q[1], q[2], col.shade); m.card.tri(q[0], q[2], q[3], col.shade); }); face(m.card, f, h, [], -0.4, h === low && middle ? col.door : col.pane); outline(m.ink, f, h, 0.01); const z = h.map((p) => p[1]); m.ink.line(at(f, 0, Math.min(...z), -0.39), at(f, 0, Math.max(...z), -0.39)); m.ink.line(at(f, h[0][0], z[0] + (Math.max(...z) - z[0]) * 0.62, -0.39), at(f, h[1][0], z[0] + (Math.max(...z) - z[0]) * 0.62, -0.39)); }
    for (let z = 8.6; z < CORNICE - 0.6; z += 0.62) for (const sg of [-1, 1]) { const e = hole.concat(low).some((p) => Math.abs(z - p[1]) < 3.2) ? 1.45 : 0.1; m.fine.line(at(f, sg * e, z, 0.008), at(f, sg * w, z, 0.008)); }
    if (round) { block(m.card, f, [[-0.16, 16.7], [0.16, 16.7], [0.26, 17.4], [-0.26, 17.4]], 0, 0.2, col.trim); } else { const g = Array.from({ length: 7 }, (_, i): P2 => [-0.8 + (i * 1.6) / 6, 17.1 - 0.45 * Math.sin((i / 6) * Math.PI)]); block(m.card, f, [...g, ...[...g].reverse().map(([x, z]): P2 => [x, z + 0.24])], 0, 0.12, col.trim); }
    for (const [z0, z1, d] of [[BAND - 0.3, BAND, 0.18], [CORNICE - 0.35, CORNICE, 0.3], [CORNICE, CORNICE + 0.3, 0.7]]) { block(m.card, f, oblong(-w - 0.03, z0, w + 0.03, z1), 0, d, col.trim, true); m.ink.line(at(f, -w, z0, d + 0.005), at(f, w, z0, d + 0.005)); m.ink.line(at(f, -w, z1, d + 0.005), at(f, w, z1, d + 0.005)); }
    for (let s = -w + 0.2; s < w; s += 0.5) block(m.card, f, oblong(s, CORNICE - 0.18, s + 0.2, CORNICE), 0.3, 0.6, col.trim);
    // The parapet: balusters in the middle, plain with round windows at the shoulders.
    face(m.card, f, oblong(-w, CORNICE + 0.3, w, TOP), [], -0.4, col.stone, true); m.card.cap([[at(f, -w, 0, -0.4), at(f, w, 0, -0.4), at(f, w, 0, 0), at(f, -w, 0, 0)].map((q) => q.slice(0, 2) as Pt)], TOP, col.trim);
    m.ink.line(at(f, -w, TOP, 0), at(f, w, TOP, 0));
    const shoulder = Math.abs(Math.abs(s0 + wide / 2 - mid) - 15.5) < wide / 2;
    if (shoulder) { face(m.card, f, disc(0, 19.6, 0.55, 16), [], 0.012, col.pane); outline(m.ink, f, disc(0, 19.6, 0.55, 16), 0.02); outline(m.ink, f, disc(0, 19.6, 0.75, 16), 0.02); urn(at(f, 0, 0, -0.2).slice(0, 2) as Pt); }
    else if (Math.abs(s0 + wide / 2 - mid) < 15) for (let s = -w + 0.3; s < w - 0.1; s += 0.42) block(m.card, f, oblong(s - 0.09, 18.8, s + 0.09, 20.1), 0, 0.1, col.trim);
    if (Math.abs(Math.abs(s0 + wide / 2 - mid) - 6.2) < wide / 2) turned(m.card, at(f, 0, 0, -0.1).slice(0, 2) as Pt, TOP, [[0.42, 0], [0.42, 0.4], [0.32, 0.45], [0.26, 1.1], [0.32, 1.7], [0.1, 1.95], [0.17, 2.1], [0.15, 2.36], [0.03, 2.48]], col.trim, 8, m.ink, [1]);
  }
  const door = front.wall(mid - 5, mid + 5, 0, 0.4);
  block(m.card, door, oblong(-5, 11.6, 5, 12.05), -0.3, 1, col.trim, true); outline(m.ink, door, oblong(-5, 11.6, 5, 12.05), 1.005);
  words(m.card, front.wall(mid - 3.4, mid + 3.4, 0, 0.32), roman, "MAJESTIC", 0.6, 0, 12.6, 0.02, col.door, 1.4);

  // --- The sides against other buildings, and the roofs.
  for (let i = 1; i < behind.length; i++) { const f = wall(behind[i - 1], behind[i], 0), w = f.w / 2; face(m.card, f, oblong(-w, FOOT - 1, w, TOP), [], 0, col.shade); m.ink.line(at(f, -w, TOP, 0), at(f, w, TOP, 0)); }
  m.card.cap([r], TOP - 0.7, col.roof);
  // Two storeys of glass behind upright fins, the upper one smaller and round.
  const lower = [...front.offset(-2.6, 2.4), ...behind.slice(1, -1).map(([x, y]): Pt => { const c: Pt = [-506, -114], l = Math.hypot(x - c[0], y - c[1]); return [x - ((x - c[0]) / l) * 2.6, y - ((y - c[1]) / l) * 2.6]; })], upper = Array.from({ length: 28 }, (_, k): Pt => { const a = (k / 28) * 2 * Math.PI, q = [Math.cos(a) * 14.2, Math.sin(a) * 10.4], t = -0.78; return [-504 + q[0] * Math.cos(t) - q[1] * Math.sin(t), -115 + q[0] * Math.sin(t) + q[1] * Math.cos(t)]; });
  for (const [p, z0, z1] of [[lower, TOP - 0.7, ONE], [upper, ONE, TWO]] as const) {
    p.forEach((a, i) => {
      const f = wall(a, p[(i + 1) % p.length], 0), w = f.w / 2, floors = z1 - z0 > 5 ? 2 : 1;
      face(m.card, f, oblong(-w, z0, w, z1), [], 0, col.glass);
      for (let k = 0; k <= floors; k++) { const z = z0 + ((z1 - z0 - 0.35) * k) / floors; block(m.card, f, oblong(-w, z, w, z + 0.35), 0, 0.14, col.fin, k < floors); m.ink.line(at(f, -w, z + 0.35, 0.145), at(f, w, z + 0.35, 0.145)); }
      for (let k = 0, n = Math.max(1, Math.round(f.w / 1.25)); k < n; k++) { const s = -w + ((k + 0.5) * f.w) / n; block(m.card, f, oblong(s - 0.05, z0, s + 0.05, z1 + 0.2), 0, 0.24, col.fin, true); }
    });
    m.card.cap([[...p]], z1, col.roof);
  }
  function urn(p: Pt) { turned(m.card, p, TOP, [[0.32, 0], [0.32, 0.35], [0.14, 0.45], [0.36, 0.95], [0.36, 1.15], [0.2, 1.3], [0.24, 1.5], [0.03, 2]], col.trim, 8, m.ink, [1, 4]); }

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(-495, 16, 118);
  return { group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: b.polys, floors: [], update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 65; } };
}

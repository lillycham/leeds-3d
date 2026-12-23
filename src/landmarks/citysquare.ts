// City Square: Colonel Harding's square of 1896-1903, by William Bakewell. The Black Prince by Thomas Brock, 1903; eight lamp bearers by Alfred Drury, "Morn" and "Even", 1899;
// James Watt and John Harrison by H. C. Fehr, Dean Hook by F. W. Pomeroy, Joseph Priestley by Drury. Traffic left the south side in 2022, but the statues stayed where they were.
// Places come from the map: the lamps stand on a circle, with low granite walls between some of them and beds inside. The height of the Black Prince comes from the lidar.
// The figures are cut from card after photographs: "Morn" has the lamp in her right hand and flowers in the left arm, "Even" has it in her left with the other arm to her head.
// Guessed: which lamp is which (they alternate here), which way each figure looks, and the pattern of the paving.
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Pt } from "../city/types.ts";
import { fineInk, ink, paper } from "../paper.ts";
import { bar as beam } from "./flights.ts";
import type { Landmark } from "./index.ts";
import { at, block, face, type Frame, oblong, outline, type P2, turned, wall } from "./kit.ts";

const col = {
  bronze: new Color("#6d8478"), deep: new Color("#5b7066"), granite: new Color("#b99a8a"), grey: new Color("#a9a79d"), lamp: new Color("#fffaf0"), stone: new Color("#e2d8c0"), band: new Color("#d9cbab"), hedge: new Color("#8f9a68"), top: new Color("#a9b27c"), bench: new Color("#7b7d78"), plaque: new Color("#7f8f82"),
};
let m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };

const MIDDLE: Pt = [-435.6, -98.2];
const LAMPS: Pt[] = [[-420.3, -77.3], [-414.2, -84], [-409.5, -94.9], [-411, -103.9], [-428.6, -122.4], [-437.1, -123.5], [-447.6, -118.8], [-454.2, -113]];
const PRINCE: Pt = [-416.2, -115];
const MEN: { at: Pt; robe: boolean; arm: "chest" | "book" | "raised" | "glass" }[] = [{ at: [-450.2, -100.8], robe: false, arm: "chest" }, { at: [-447.9, -98.8], robe: true, arm: "book" }, { at: [-434.7, -84.6], robe: true, arm: "raised" }, { at: [-432.5, -82.7], robe: false, arm: "glass" }];
const WALLS: Pt[][] = [[[-412.6, -86.1], [-411.1, -89.2], [-410.3, -91.4], [-409.9, -93.9]], [[-438.1, -123.3], [-440.4, -122.9], [-442.7, -122.2], [-446.6, -120.2]], [[-420.2, -118.5], [-423, -120.2], [-425.1, -121.3], [-427.7, -122.1]], [[-411.2, -104.9], [-411.6, -107.2], [-412.2, -109.5], [-413.7, -112.8]]];
const BEDS: Pt[][] = [
  [[-430.8, -118.1], [-431, -114.3], [-428.4, -113.4], [-426.5, -112.4], [-425, -111.3], [-422.2, -113.4], [-424.8, -115.5], [-427.4, -117]], [[-445.1, -114.4], [-442.5, -111.6], [-440, -112.9], [-438, -113.6], [-436.1, -114], [-435.8, -117.5], [-439.1, -117], [-441.9, -116.1]],
  [[-419, -110.5], [-421.6, -107.6], [-420.1, -105.3], [-419.3, -103.3], [-418.8, -101.5], [-415.3, -101.4], [-416, -104.7], [-417.1, -107.4]], [[-415, -96.3], [-418.9, -96.2], [-419.5, -93.5], [-420.4, -91.6], [-421.4, -90], [-419, -87.4], [-417.1, -90.1], [-415.9, -92.8]],
];
const BENCHES: Pt[] = [[-439.2, -108.5], [-438.2, -109.1], [-431.6, -110.3], [-428.9, -109.3], [-427.8, -108.7], [-424.2, -105.7], [-422.6, -103.1], [-422.4, -102], [-422.2, -97], [-422.4, -95.7], [-423.2, -93.6], [-423.8, -92.5]];

/** A frame that looks along a direction from a point. */
const facing = (o: Pt, to: Pt, z: number): Frame => { const l = Math.hypot(to[0] - o[0], to[1] - o[1]), n: Pt = [(to[0] - o[0]) / l, (to[1] - o[1]) / l]; return { o, n, t: [-n[1], n[0]], z }; };
const box = (f: Frame, half: number, z0: number, z1: number, c: Color, deep = half) => { const r = oblong(-half, z0, half, z1); block(m.card, f, r, -deep, deep, c, true); m.card.cap([[at(f, -half, 0, -deep), at(f, half, 0, -deep), at(f, half, 0, deep), at(f, -half, 0, deep)].map((q) => q.slice(0, 2) as Pt)], f.z + z1, c); outline(m.ink, f, r, deep + 0.005); outline(m.ink, { ...f, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]] }, r, deep + 0.005); };

export function citySquare(_city: City, height: Height): Landmark {
  m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet() };
  const solids: Pt[][] = [], square = (c: Pt, r: number): Pt[] => [[c[0] - r, c[1] - r], [c[0] + r, c[1] - r], [c[0] + r, c[1] + r], [c[0] - r, c[1] + r]];
  paving(height);
  LAMPS.forEach((p, i) => { bearer(facing(p, [2 * p[0] - MIDDLE[0], 2 * p[1] - MIDDLE[1]], height(...p)), i % 2 === 0); solids.push(square(p, 0.6)); });
  for (const { at: p, robe, arm } of MEN) { man(facing(p, [p[0] + 0.7, p[1] - 0.72], height(...p)), robe, arm); solids.push(square(p, 0.75)); }
  prince(facing(PRINCE, [PRINCE[0] + 0.94, PRINCE[1] + 0.35], height(...PRINCE)), solids);

  for (const w of WALLS) for (let i = 1; i < w.length; i++) for (const f of [wall(w[i - 1], w[i], height(...w[i])), wall(w[i], w[i - 1], height(...w[i]))]) {
    const g = f.w / 2, step = 0.42;
    block(m.card, f, oblong(-g, -0.6, g, 0.3), 0, 0.2, col.granite); block(m.card, f, oblong(-g, 0.82, g, 1), 0, 0.22, col.granite);
    for (let s = -g + 0.2; s < g; s += step) block(m.card, f, oblong(s - 0.08, 0.3, s + 0.08, 0.82), 0, 0.09, col.granite);
    for (const z of [0.3, 0.82, 1]) m.ink.line(at(f, -g, z, 0.225), at(f, g, z, 0.225));
  }
  for (const w of WALLS) solids.push([...w.map(([x, y]): Pt => [x + (x - MIDDLE[0]) * 0.009, y + (y - MIDDLE[1]) * 0.009]), ...[...w].reverse().map(([x, y]): Pt => [x - (x - MIDDLE[0]) * 0.009, y - (y - MIDDLE[1]) * 0.009])]);
  for (const b of BEDS) {
    const r = b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? b : [...b].reverse(), z = Math.max(...r.map((p) => height(...p))) + 0.55;
    r.forEach((a, i) => { const f = wall(a, r[(i + 1) % r.length], 0), w = f.w / 2; face(m.card, f, oblong(-w, z - 1.4, w, z - 0.25), [], 0, col.granite); face(m.card, f, oblong(-w, z - 0.25, w, z), [], -0.1, col.hedge); for (const y of [z - 0.25]) m.ink.line(at(f, -w, y, 0), at(f, w, y, 0)); });
    m.card.cap([r], z - 0.25, col.stone);
    m.card.cap([r.map(([x, y]): Pt => { const c = [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length]; return [x + (c[0] - x) * 0.05, y + (c[1] - y) * 0.05]; })], z, col.top);
    solids.push(r);
  }
  for (const p of BENCHES) { const f = facing(p, MIDDLE, height(...p)); for (const [z0, z1, d0, d1] of [[0.4, 0.48, -0.25, 0.25], [0.48, 0.9, -0.3, -0.25]]) block(m.card, f, oblong(-0.42, z0, 0.42, z1), d0, d1, col.bench, true); m.card.cap([[at(f, -0.42, 0, -0.25), at(f, 0.42, 0, -0.25), at(f, 0.42, 0, 0.25), at(f, -0.42, 0, 0.25)].map((q) => q.slice(0, 2) as Pt)], f.z + 0.4, col.bench, true); for (const s of [-0.36, 0.36]) block(m.card, f, oblong(s - 0.03, -0.3, s + 0.03, 0.4), -0.22, 0.22, col.bench, true); }

  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk), c = new Vector3(MIDDLE[0], 10, -MIDDLE[1]);
  return {
    group: new Group().add(body, new LineSegments(m.ink.edges(), ink), detail), solids: solids.map((r) => [r]), floors: [],
    update(camera: PerspectiveCamera) { detail.visible = camera.position.distanceTo(c) * Math.tan((camera.fov * Math.PI) / 360) < 60; },
  };
}

/** Rings and spokes of paler stone, laid on the ground. */
function paving(height: Height) {
  const p = (r: number, a: number): Pt => [MIDDLE[0] + r * Math.cos(a), MIDDLE[1] + r * Math.sin(a)], post = [[-424.2, -67.9], [-465.8, -110.9]], front = ([x, y]: Pt) => (x - post[0][0]) * (post[1][1] - post[0][1]) - (y - post[0][1]) * (post[1][0] - post[0][0]) < -40; // clear of the old post office
  const tile = (q: Pt[], c: Color) => { if (q.every(front)) { const z = q.map((k) => [...k, height(...k) + 0.035]); m.card.tri(z[0], z[1], z[2], c); m.card.tri(z[0], z[2], z[3], c); return z; } };
  const N = 72;
  for (const [r, w, c] of [[4.2, 1.2, col.band], [11.5, 0.7, col.band], [22.8, 0.8, col.band]] as const) for (let k = 0; k < N; k++) { const [a, b] = [(k / N) * 2 * Math.PI, ((k + 1) / N) * 2 * Math.PI], z = tile([p(r, a), p(r + w, a), p(r + w, b), p(r, b)], c); if (z) { m.fine.line(z[0], z[3]); m.fine.line(z[1], z[2]); } }
  for (let k = 0; k < 12; k++) for (let r = 5.6; r < 22; r += 1.9) { if (r > 9.8 && r < 12.4) continue; const a = ((k + 0.5) / 12) * 2 * Math.PI, d = 0.3 / r, e = 0.3 / (r + 1.9); tile([p(r, a - d), p(Math.min(22.7, r + 1.88), a - e), p(Math.min(22.7, r + 1.88), a + e), p(r, a + d)], col.stone); }
}

/** A bar of bronze from joint to joint, in the frame of a figure: across, up, forward. */
const limb = (f: Frame, a: [number, number, number], b: [number, number, number], r: number, c = col.bronze) => beam(m.card, at(f, ...a), at(f, ...b), r, c);
const ball = (f: Frame, s: number, z: number, d: number, r: number, c = col.bronze) => turned(m.card, at(f, s, 0, d).slice(0, 2) as Pt, f.z + z, [[r * 0.4, -r], [r * 0.85, -r * 0.5], [r, 0], [r * 0.85, r * 0.5], [r * 0.4, r]], c, 8);

/** One of Drury's eight, a little over life size, on a granite pedestal. */
function bearer(g: Frame, morn: boolean) {
  box(g, 0.56, -0.8, 0.3, col.grey); box(g, 0.44, 0.3, 1.25, col.granite); box(g, 0.54, 1.25, 1.42, col.grey); box(g, 0.36, 1.42, 1.62, col.deep);
  const f: Frame = { ...g, z: g.z + 1.62 }, up = morn ? -1 : 1; // from the front her right hand is on the left
  turned(m.card, at(f, 0.03, 0, 0).slice(0, 2) as Pt, f.z, [[0.17, 0], [0.12, 0.12], [0.13, 0.4], [0.17, 0.55], [0.17, 0.72], [0.25, 0.95], [0.24, 1.05], [0.17, 1.22], [0.2, 1.42], [0.22, 1.5], [0.09, 1.6], [0.07, 1.68]], col.bronze, 10);
  ball(f, 0, 1.82, 0.02, 0.14); ball(f, 0, 1.92, -0.07, 0.1, col.deep); // the head and her hair
  limb(f, [0.2 * up, 1.5, 0], [0.26 * up, 1.95, 0.02], 0.055); limb(f, [0.26 * up, 1.95, 0.02], [0.2 * up, 2.3, 0.04], 0.045);
  if (morn) { limb(f, [0.2, 1.5, 0], [0.3, 1.2, 0.04], 0.055); limb(f, [0.3, 1.2, 0.04], [0, 1.18, 0.24], 0.045); for (const [s, z] of [[-0.06, 1.24], [0.06, 1.27], [0, 1.34]]) ball(f, s, z, 0.24, 0.07, col.deep); }
  else { limb(f, [-0.2, 1.5, 0], [-0.36, 1.78, 0.06], 0.055); limb(f, [-0.36, 1.78, 0.06], [-0.1, 1.92, 0.1], 0.045); }
  // A sash that slips from the hip.
  const s: P2[] = [[-0.27, 0.98], [0.24, 0.86], [0.27, 0.98], [-0.1, 1.08]]; block(m.card, f, s, 0.17, 0.25, col.deep); block(m.card, f, [[0.16, 0.55], [0.32, 0.5], [0.27, 0.95], [0.17, 0.92]], -0.05, 0.05, col.deep, true);
  // The torch.
  const t = at(f, 0.2 * up, 0, 0.04).slice(0, 2) as Pt;
  turned(m.card, t, f.z + 2.1, [[0.03, 0], [0.04, 0.2], [0.045, 0.6], [0.09, 0.72], [0.17, 0.78], [0.17, 0.82]], col.deep, 8, m.ink, [4]);
  turned(m.card, t, f.z + 2.92, [[0.09, 0], [0.13, 0.1], [0.1, 0.26], [0.02, 0.46]], col.lamp, 8, m.ink, [0]);
}

/** A man of the town in bronze on a tall pedestal. */
function man(g: Frame, robe: boolean, arm: string) {
  box(g, 0.72, -0.8, 0.62, col.granite); box(g, 0.64, 0.62, 0.98, col.grey); box(g, 0.5, 0.98, 1.85, col.granite); box(g, 0.6, 1.85, 2.02, col.grey); box(g, 0.44, 2.02, 2.26, col.deep);
  const q = oblong(-0.28, 1.15, 0.28, 1.65); face(m.card, g, q, [], 0.51, col.plaque); outline(m.ink, g, q, 0.515);
  const f: Frame = { ...g, z: g.z + 2.26 }, H = 1.3; // the scale of the figure
  const o = at(f, 0, 0, 0).slice(0, 2) as Pt, v = (p: [number, number][]): [number, number][] => p.map(([r, z]) => [r * H, z * H]);
  const L = (a: [number, number, number], b: [number, number, number], r: number, c = col.bronze) => limb(f, [a[0] * H, a[1] * H, a[2] * H], [b[0] * H, b[1] * H, b[2] * H], r * H, c);
  if (robe) turned(m.card, o, f.z, v([[0.34, 0], [0.3, 0.3], [0.25, 0.8], [0.27, 1.1], [0.29, 1.35], [0.2, 1.48], [0.07, 1.52]]), col.bronze, 10, m.ink, [0]);
  else {
    for (const s of [-0.1, 0.1]) { L([s, 0.02, s * 0.6], [s, 0.45, s * 0.6], 0.06); L([s, 0.45, s * 0.6], [s * 0.9, 0.85, 0], 0.085); L([s, 0.04, s * 0.6 - 0.05], [s, 0.04, s * 0.6 + 0.16], 0.05); }
    turned(m.card, o, f.z + 0.55 * H, v([[0.02, 0.02], [0.29, 0], [0.24, 0.25], [0.2, 0.42], [0.25, 0.75], [0.17, 0.92], [0.07, 0.97]]), col.bronze, 10, m.ink, [1]); // a coat to the knee
  }
  ball(f, 0, 1.68 * H, 0.02, 0.13 * H); ball(f, 0, 1.73 * H, -0.06, 0.12 * H, col.deep);
  const S = 1.42;
  if (arm === "raised") { L([-0.22, S, 0], [-0.36, 1.7, 0.08], 0.07); L([-0.36, 1.7, 0.08], [-0.33, 2.02, 0.14], 0.055); } else if (arm === "book") { L([-0.22, S, 0], [-0.4, 1.15, 0], 0.07); L([-0.4, 1.15, 0], [-0.46, 0.88, 0.1], 0.055); } else { L([-0.22, S, 0], [-0.33, 1.15, 0.05], 0.07); L([-0.33, 1.15, 0.05], [-0.1, 1.3, 0.28], 0.055); }
  L([0.22, S, 0], [0.33, 1.13, 0.04], 0.07); L([0.33, 1.13, 0.04], arm === "glass" ? [0.14, 1.2, 0.3] : [0.28, 0.9, 0.16], 0.055);
  if (arm === "book" || arm === "raised") block(m.card, { ...f, o: at(f, 0.28 * H, 0, 0.2).slice(0, 2) as Pt }, oblong(-0.09, 0.85 * H, 0.09, 1.08 * H), -0.04, 0.04, col.deep, true);
}

/** The Black Prince: horse and rider in profile, cut from card of different thickness. The frame looks along the side, so s runs forward. */
function prince(side: Frame, solids: Pt[][]) {
  // `side.n` points where he rides. Turn it, so that s is forward and d is to his right.
  const f: Frame = { o: side.o, t: side.n, n: [side.n[1], -side.n[0]], z: side.z }, back = (g: Frame): Frame => ({ ...g, t: [-g.t[0], -g.t[1]], n: [-g.n[0], -g.n[1]] });
  const plinth = (hs: number, hd: number, z0: number, z1: number, c: Color) => { const r = [[-hs, -hd], [hs, -hd], [hs, hd], [-hs, hd]].map(([s, d]) => at(f, s, 0, -d).slice(0, 2) as Pt), a = r.reduce((v, p, i) => { const q = r[(i + 1) % 4]; return v + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? r : r.reverse(); m.card.cap([a], f.z + z1, c); a.forEach((p, i) => { const g = wall(p, a[(i + 1) % 4], f.z), k = oblong(-g.w / 2, z0, g.w / 2, z1); face(m.card, g, k, [], 0, c); outline(m.ink, g, k, 0.005); }); return a; };
  solids.push(plinth(3.1, 2.1, -0.8, 0.35, col.grey)); plinth(2.75, 1.75, 0.35, 0.75, col.grey); plinth(2.45, 1.4, 0.75, 1.15, col.deep); plinth(2.2, 1.15, 1.15, 3.3, col.granite); plinth(2.55, 1.5, 3.3, 3.55, col.grey); plinth(2.3, 1.2, 3.55, 3.85, col.grey);
  for (const g of [f, back(f)]) { const r = oblong(-1.4, 1.6, 1.4, 2.9); block(m.card, g, r, 1.15, 1.2, col.plaque); outline(m.ink, g, r, 1.205); m.fine.line(at(g, -1.3, 2.05, 1.21), at(g, 1.3, 2.05, 1.21)); }
  const K = 1.25, g: Frame = { ...f, z: f.z + 3.85 }, cut = (r: P2[], half: number, off = 0, c = col.bronze) => { const p = r.map(([s, z]): P2 => [s * K, z * K]), a = p.reduce((v, q, i) => { const o = p[(i + 1) % p.length]; return v + q[0] * o[1] - o[0] * q[1]; }, 0) > 0 ? p : [...p].reverse(); block(m.card, g, a, (off - half) * K, (off + half) * K, c, true); outline(m.ink, g, a, (off + half) * K + 0.004); outline(m.ink, g, a, (off - half) * K - 0.004); };
  cut([[-1.25, 1.55], [-1.05, 1.25], [-0.5, 1.15], [0.3, 1.12], [0.85, 1.3], [1.05, 1.7], [0.95, 2.05], [0.5, 2.1], [-0.2, 2.02], [-0.8, 2.12], [-1.2, 2]], 0.3); // body
  cut([[-1.1, 1.6], [-0.5, 1.4], [0.35, 1.38], [0.85, 1.55], [0.85, 1.9], [0.3, 1.98], [-0.3, 1.9], [-0.9, 1.98]], 0.36); // its round side
  cut([[0.75, 1.6], [1.05, 1.75], [1.3, 2.15], [1.5, 2.12], [1.72, 1.84], [1.9, 1.92], [1.86, 2.2], [1.62, 2.58], [1.55, 2.78], [1.42, 2.6], [1.15, 2.65], [0.8, 2.45], [0.5, 2.05]], 0.15);
  cut([[-1.25, 1.75], [-0.7, 1.35], [-0.95, 0.78], [-1.2, 0.38], [-1.12, 0], [-1.42, 0], [-1.42, 0.42], [-1.2, 0.85]], 0.1, 0.2); cut([[-1.1, 1.65], [-0.5, 1.35], [-0.6, 0.82], [-0.45, 0.42], [-0.28, 0], [-0.58, 0], [-0.68, 0.42], [-0.85, 0.85]], 0.1, -0.2);
  cut([[0.35, 1.4], [0.78, 1.45], [0.6, 0.78], [0.55, 0.36], [0.62, 0], [0.33, 0], [0.36, 0.4], [0.38, 0.8]], 0.09, -0.19); cut([[0.55, 1.4], [0.98, 1.6], [1.38, 1.08], [1.22, 0.68], [1.02, 0.6], [1, 0.74], [1.14, 1], [0.8, 1.15]], 0.09, 0.19);
  cut([[-1.18, 2], [-1.55, 1.88], [-1.72, 1.4], [-1.62, 1], [-1.44, 1.1], [-1.45, 1.5], [-1.15, 1.75]], 0.08); // tail
  cut([[-0.95, 2.06], [-0.1, 1.98], [-0.1, 2.1], [-0.9, 2.18]], 0.32, 0, col.deep); // the harness
  // The rider points ahead of him.
  for (const o of [-0.42, 0.42]) { cut([[-0.15, 2.15], [0.25, 2.2], [0.42, 1.65], [0.36, 1.12], [0.55, 1.02], [0.2, 0.98], [0.2, 1.6], [-0.1, 1.85]], 0.08, o); }
  cut([[-0.32, 2.05], [0.24, 2.05], [0.28, 2.25], [0.18, 2.4], [0.26, 2.85], [0.1, 3.02], [-0.14, 3.02], [-0.26, 2.8], [-0.2, 2.4], [-0.36, 2.2]], 0.24);
  const L = (a: [number, number, number], b: [number, number, number], r: number, c = col.bronze) => beam(m.card, at(g, a[0] * K, a[1] * K, a[2] * K), at(g, b[0] * K, b[1] * K, b[2] * K), r * K, c);
  L([0.02, 2.9, 0.26], [0.42, 2.72, 0.34], 0.08); L([0.42, 2.72, 0.34], [0.85, 2.62, 0.34], 0.06); L([0.85, 2.62, 0.34], [1.02, 2.56, 0.34], 0.03);
  L([0.02, 2.9, -0.26], [0.18, 2.55, -0.36], 0.08); L([0.18, 2.55, -0.36], [0.5, 2.4, -0.14], 0.06); L([0.5, 2.4, -0.1], [1.6, 2.1, 0], 0.012, col.deep);
  L([-0.2, 2.2, -0.36], [-0.75, 1.55, -0.45], 0.03, col.deep); // his sword
  const h = at(g, 0.02 * K, 0, 0).slice(0, 2) as Pt;
  turned(m.card, h, g.z + 3 * K, [[0.12, 0], [0.17, 0.1], [0.17, 0.28], [0.12, 0.42], [0.02, 0.54]], col.bronze, 8, m.ink, [1, 2]);
}

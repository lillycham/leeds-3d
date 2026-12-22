// Victoria Gate and John Lewis, by ACME, 2016.
// Outlines and heights come from the map and the lidar. The plan of the arcades follows the architects' ground-floor plan.
// The facades follow photographs, and published sizes: a diagonal grid of 4.2 m, no more than 40 cm deep.
// Guessed: which diamonds are glass, the number of rows, window places, and the shopfronts. The names are real (see signs.ts).
import { Color, Group, LineSegments, Mesh, MeshBasicMaterial, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { distance } from "../city/line.ts";
import { Sheet } from "../city/mesh.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import type { Landmark } from "./index.ts";
import { Signs } from "./signs.ts";
import { at, beam, block, drum, face, type Frame, oblong, outline, type P2, Path, run, skin, wall, words } from "./kit.ts";

const col = {
  white: new Color("#efe9dc"), rib: new Color("#f7f2e6"), stone: new Color("#e7dfcd"), brick: new Color("#b98474"), shade: new Color("#a87566"), rust: new Color("#c19474"), zinc: new Color("#bdbcb4"),
  black: new Color("#5a544e"), pane: new Color("#93a4a6"), sky: new Color("#a9bcc0"), gold: new Color("#cfa757"), bright: new Color("#e6c67e"), roof: new Color("#dcd6c7"), glow: new Color("#ece4f7"),
  floor: ["#e4ddcf", "#c9c4ba", "#aaa69f"].map((c) => new Color(c)), clear: new Color("#ffffff"),
};
const m = { card: new Sheet(), ink: new Sheet(), fine: new Sheet(), glass: new Sheet(), glow: new Sheet() };

const start = () => { for (const k of Object.keys(m) as (keyof typeof m)[]) m[k] = new Sheet(); };
/** Repeatable odds, so the same diamonds are glass every time. */
const chance = (a: number, b: number) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };

function finish(spots: Pt[], z: number, reachAt: number) {
  const body = new Mesh(m.card.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new LineSegments(m.fine.edges(), fineInk);
  const group = new Group().add(body, new Mesh(m.glass.mesh(), glass), new Mesh(m.glow.mesh(), new MeshBasicMaterial({ vertexColors: true })), new LineSegments(m.ink.edges(), ink), detail);
  const near = spots.map(([a, b]) => new Vector3(a, z + 6, -b));
  return { group, see: (c: PerspectiveCamera) => { const reach = reachAt / Math.tan((c.fov * Math.PI) / 360); detail.visible = near.some((p) => c.position.distanceTo(p) < reach); } };
}

/** One diamond between four points of a grid on a path, in steps. depth > 0 stands out towards the middle. */
function diamond(p: Path, s: number, w: number, z: [number, number, number], depth: number, steps: number, c: Color, base: number, lift = 0) {
  const ring = (t: number, d: number) => [[s - (w / 2) * t, z[1]], [s, z[1] + (z[0] - z[1]) * t], [s + (w / 2) * t, z[1]], [s, z[1] + (z[2] - z[1]) * t]].map(([a, y]) => [...p.at(a, d), base + y]);
  for (let k = 0; k < steps; k++) {
    const d = lift + (depth * (k + 1)) / steps, o = ring(1 - k / steps, d), i = ring(1 - (k + 1) / steps, d), under = ring(1 - k / steps, lift + (depth * k) / steps);
    for (let q = 0; q < 4; q++) {
      const r = (q + 1) % 4;
      if (k) { m.card.tri(under[q], under[r], o[r], c); m.card.tri(under[q], o[r], o[q], c); }
      if (k === steps - 1) m.card.tri(o[q], o[r], i[q], c);
      else { m.card.tri(o[q], o[r], i[r], c); m.card.tri(o[q], i[r], i[q], c); }
      m.fine.line(o[q], o[r]);
    }
  }
}

// --- John Lewis --------------------------------------------------------------------

/** Heights of the crossing points. Each row is shorter than the one below, so the diamonds shrink as they climb. */
const ROWS = [5.3, 9.4, 13.1, 16.2, 18.8, 21.0, 22.9, 24.6];

export function johnLewis(b: Building, height: Height, roman: Font): Landmark {
  start();
  const ring = b.polys[0][0], cut = Math.max(...ring.map((q) => q[0])), base = height(226, 90) - 0.3;
  // Start the front at the cut edge of the board, so the pattern runs unbroken round the street sides.
  const first = ring.findIndex((q, i) => q[0] > cut - 0.05 && ring[(i + 1) % ring.length][0] < cut - 0.05), street: Pt[] = [];
  for (let k = 0; k < ring.length; k++) { const q = ring[(first + k) % ring.length]; street.push(q); if (k && q[0] > cut - 0.05) break; }
  const p = new Path(round(street, 3.2)), n = Math.round(p.length / 4.2), w = p.length / n;
  const node = (i: number, k: number) => [...p.at(i * w, 0.4), base + ROWS[k]];

  // The wall behind everything.
  for (let i = 0; i < n * 2; i++) { const f = p.wall((i * w) / 2, ((i + 1) * w) / 2, base, -0.02); face(m.card, f, oblong(-f.w / 2, -4, f.w / 2, 23.2), [], 0, col.white); }

  const corner = (s: number) => { const a = p.at(s - 2.5), c = p.at(s), e = p.at(s + 2.5); return Math.abs(Math.sin(Math.atan2(e[1] - c[1], e[0] - c[0]) - Math.atan2(c[1] - a[1], c[0] - a[0]))) > 0.25; };
  for (let k = 0; k < ROWS.length; k++) for (let i = 0; i <= n; i++) {
    const s = (i + (k % 2 ? 0.5 : 0)) * w;
    if (s > p.length + 0.01) continue;
    // Infill: a diamond centred on this crossing, or half of one at the foot.
    const low = k ? ROWS[k - 1] : ROWS[0], high = ROWS[Math.min(k + 1, ROWS.length - 1)];
    const lit = [-6, -3, 0, 3, 6].some((d) => corner(s + d)) && k > 0 && k < 7 ? chance(i, k) < 0.75 : k > 0 && k < 6 && chance(i * 3, k * 7) < 0.13;
    if (s > w * 0.4 && s < p.length - w * 0.4 && k < ROWS.length - 1) {
      if (lit) pane(p, s, w, [low, ROWS[k], high], base);
      else diamond(p, s, w * 0.9, [low + (ROWS[k] - low) * 0.1, ROWS[k], high - (high - ROWS[k]) * 0.1], 0.3, 4, col.white, base, 0.02);
    }
    // Polished ribs up to the next row, left and right.
    if (k === ROWS.length - 1) continue;
    for (const sg of [-0.5, 0.5]) {
      const t = s / w + sg;
      if (t < -0.01 || t > n + 0.01) continue;
      beam(m.card, node(s / w, k), node(t, k + 1), 0.17, col.rib);
      m.ink.line([...p.at(s, 0.6), base + ROWS[k]], [...p.at(t * w, 0.6), base + ROWS[k + 1]]);
    }
  }
  // Zigzag top: a folded point over each diamond of the last full row.
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * w, z = base + ROWS[7], k = ROWS.length - 2, a = [...p.at(s - w / 2, 0.35), base + ROWS[k]], c = [...p.at(s + w / 2, 0.35), base + ROWS[k]], top = [...p.at(s, 0.35), z], back = [...p.at(s, -2.2), z - 1.3];
    m.card.tri(a, c, top, col.white);
    m.card.tri(a, top, back, col.rib); m.card.tri(top, c, back, col.white);
    for (const [u, v] of [[a, top], [top, c], [top, back]]) m.ink.line(u, v);
  }
  skin(m.card, [{ pts: p.offset(0.05), z: base + 23.2 }, { pts: p.offset(-2.6), z: base + 23.25 }], col.roof, undefined, [], true);

  // Ground floor: a stone frame round tall shop windows.
  const bays = Math.round(p.length / 6.3), g = p.length / bays;
  for (let i = 0; i < bays; i++) {
    const f = p.wall(i * g, (i + 1) * g, base, 0.1), h = f.w / 2, door = i % 6 === 2;
    face(m.card, f, oblong(-h, -3, h, 5.1), [], 0, col.stone);
    if (f.w < 4) continue;
    const win = oblong(-h + 0.55, door ? 0 : 0.6, h - 0.55, 3.9);
    face(m.card, f, win, [], 0.03, col.pane);
    outline(m.ink, f, win, 0.035);
    for (const s of [-0.2, 0.2]) outline(m.fine, f, [[s * f.w, door ? 0 : 0.6], [s * f.w, 3.9]], 0.035, false);
    if (door) words(m.card, f, roman, "John Lewis", 0.62, 0, 4.2, 0.05, col.black);
  }
  skin(m.card, [{ pts: p.offset(0.1), z: base + 4.95 }, { pts: p.offset(0.5), z: base + 5.05 }, { pts: p.offset(0.5), z: base + 5.4 }, { pts: p.offset(0), z: base + 5.5 }], col.stone, m.ink, [1, 2], true);
  // Name, high on the two street corners.
  for (const s of [p.length * 0.1, p.length * 0.9]) words(m.card, p.wall(s - 6, s + 6, base, 0.72), roman, "John Lewis", 1.7, 0, 13.6, 0, col.black);

  // Roof, plant rooms, and the cut face at the edge of the board.
  m.card.cap([ring], base + 23.2, col.roof);
  const last = wall(street.at(-1)!, street[0], base);
  face(m.card, last, oblong(-last.w / 2 + 0.2, -4, last.w / 2 - 0.2, 23.2), [], 0.01, col.stone); // from one end of the street front to the other
  for (const [x0, y0, x1, y1, h] of [[236, 86, 252, 122, 4.6], [254, 58, 268, 82, 3.6]]) {
    const r: Pt[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    m.card.walls([r], base + 23.2, base + 23.2 + h, col.zinc, 1);
    m.card.cap([r], base + 23.2 + h, col.roof);
    r.forEach((q, i) => { m.ink.line([...q, base + 23.2 + h], [...r[(i + 1) % 4], base + 23.2 + h]); m.ink.line([...q, base + 23.2], [...q, base + 23.2 + h]); });
  }
  const { group, see } = finish([[228, 50], [250, 50], [226, 95], [232, 134], [255, 134]], base, 75);
  return { group, solids: [[grown(p, 0.5)]] as Poly[], floors: [], update: see };
}
/** The outline a walker meets: the street side moved out by d, closed along the edge of the board. */
const grown = (p: Path, d: number): Pt[] => p.offset(d, 3);

function pane(p: Path, s: number, w: number, z: [number, number, number], base: number) {
  const [l, t, r, b] = [[s - w / 2, z[1]], [s, z[2]], [s + w / 2, z[1]], [s, z[0]]].map(([a, y]) => [...p.at(a, 0.06), base + y]);
  m.card.tri(l, b, t, col.sky); m.card.tri(b, r, t, col.sky); // creased down the middle, so it can turn a corner
}

/** Rounds the corners of an open line. */
function round(pts: Pt[], r: number): Pt[] {
  return pts.flatMap((p, i) => {
    if (i === 0 || i === pts.length - 1) return [p];
    const a = pts[i - 1], b = pts[i + 1], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la / 2, lb / 2);
    const u: Pt = [p[0] + ((a[0] - p[0]) * k) / la, p[1] + ((a[1] - p[1]) * k) / la], v: Pt = [p[0] + ((b[0] - p[0]) * k) / lb, p[1] + ((b[1] - p[1]) * k) / lb];
    return [0, 0.25, 0.5, 0.75, 1].map((t): Pt => [(1 - t) ** 2 * u[0] + 2 * t * (1 - t) * p[0] + t * t * v[0], (1 - t) ** 2 * u[1] + 2 * t * (1 - t) * p[1] + t * t * v[1]]);
  });
}

// --- Victoria Gate -------------------------------------------------------------------

/** From the published plan (pixels, y down, 2.115 to the metre) to the city grid: turned 8.5 degrees. */
const plan = (x: number, y: number): Pt => { const a = (x - 400) / 2.115, b = (y - 323) / 2.115; return [153 + 0.989 * a - 0.148 * b, 147 - 0.148 * a - 0.989 * b]; };

const NORTH_WALL = [[388, 425], [397, 415], [410, 405], [427, 396], [447, 388], [470, 382], [500, 376], [525, 373], [549, 371]].map(([x, y]) => plan(x, y));
const SOUTH_WALL = [[380, 468], [400, 470], [430, 468], [470, 464], [510, 458], [549, 450]].map(([x, y]) => plan(x, y));
/** The leaf-shaped island, anticlockwise from its west tip. */
const ISLAND = [[410, 433], [413, 440], [425, 446], [445, 447], [480, 442], [510, 436], [531, 432], [534, 428], [534, 395], [531, 392], [510, 394], [480, 399], [445, 410], [425, 419], [414, 426]].map(([x, y]) => plan(x, y));

export function victoriaGate(b: Building, height: Height, roman: Font, city: City): Landmark {
  start();
  const signs = new Signs(city, roman, b.polys, 20, false);
  const r = b.polys[0][0], find = (x: number, y: number) => r.reduce((k, q, i) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(r[k][0] - x, r[k][1] - y) ? i : k), 0);
  const part = (i: number, j: number) => { const out: Pt[] = []; for (let k = i; ; k = (k + 1) % r.length) { out.push(r[k]); if (k === j) return out; } };
  const z = height(165, 80);
  const sw = find(127.92, 57.62), se = find(214.27, 67.77), ne = find(219.1, 118.85), nw = find(147.77, 142.66);
  // The shallow doorway recess on Eastgate is left out: the pleats run straight past it.
  const southStreet = part(sw, se), northStreet = part(ne, nw).filter(([x, y]) => !(x > 180 && x < 187.5 && y > 139)), wn = NORTH_WALL[0], ws = SOUTH_WALL[0];

  // Street sides. North: stone shopfronts, then three storeys of pleated brick. South: stone, with a metal top storey.
  const n = new Path(round([...northStreet, [138.1, 100.4]], 2.4)), s = new Path(round([[133.3, 80.8], ...southStreet], 2.4));
  shopfronts(n, z, 5.2, 1);
  pleats(n, z, [5.2, 9.2, 13.2, 19.4], (k) => (Math.floor(k / 12) % 3 === 1 ? col.stone : col.brick), 0.3);
  // The stone turns in at the end, to meet the arcade wall.
  const jamb = wall([138.1, 100.4], wn, z);
  face(m.card, jamb, oblong(-jamb.w / 2, -4, jamb.w / 2, 10.9), [], 0, col.stone);
  // Above the arcade roof the brick front stands alone here, so it needs an end and a back.
  face(m.card, jamb, oblong(-jamb.w / 2, 10.9, -jamb.w / 2 + 0.6, 19.3), [], 0, col.brick);
  screen(new Path([[138.7, 100.3], [141.5, 113.1]]), z, 9.5, 19.3);
  shopfronts(s, z, 9.2, 2);
  pleats(new Path(s.offset(-0.7, 1.5)), z, [9.2, 14.8], (k) => (chance(k, 3) < 0.4 ? col.rust : chance(k, 9) < 0.5 ? col.zinc : col.stone), 0.45);

  // Solid blocks: the north one spreads over the north arcade and the island from the first floor up.
  const northGround = [...northStreet, wn, ...NORTH_WALL.slice(1)], southGround = [ws, ...southStreet, ...[...SOUTH_WALL].reverse().slice(0, -1)];
  const upper: Pt[] = [...northStreet, [140.9, 113.2], [158, 106], [157.5, 90.5], ...ISLAND.slice(3, 7), [206, 88], [207.5, 115.5]];
  m.card.cap([upper], z + 19.3, col.roof);
  m.card.cap([southGround], z + 9.3, col.roof);
  const topSouth = [...s.offset(-0.75, 3), [213, 66] as Pt, [172, 67.5] as Pt, [131.5, 66] as Pt];
  m.card.cap([topSouth], z + 14.8, col.roof);
  screen(new Path([[213, 66], [172, 67.5], [131.5, 66]]), z, 9.25, 14.8);
  screen(new Path([[140.9, 113.2], [158, 106], [157.5, 90.5], ...ISLAND.slice(3, 7), [206, 88], [207.5, 115.5], [219.1, 118.85]]), z, 10.92, 19.3);

  // Inside: both arcades and the hall share one outline, with the island in the middle.
  // Each runs with the arcade on its right, which is where the shops face.
  // The outer two turn the corner at the far end, to close the blocks where they meet the link.
  const inN = new Path(round([...NORTH_WALL, r[ne]], 1.5)), inS = new Path(round([r[se], ...[...SOUTH_WALL].reverse()], 1.5)), isle = new Path(ISLAND, true);
  for (const p of [inN, inS, isle]) { shops(p, height, signs); quilt(p, z); }

  const link: Pt[] = [r[se], r[(se + 2) % r.length], r[(ne + r.length - 2) % r.length], r[ne]];
  const hall: Pt[] = [...SOUTH_WALL, link[0], link[1], link[2], link[3], ...[...NORTH_WALL].reverse()];
  const inside = (q: Pt) => within(q, hall) && !within(q, ISLAND);
  zigzag(hall, inside, height);
  roofs(hall, upper, inside, z);
  lamps(z);
  entrance(ws, wn, z, roman);
  for (const [a, c] of [[link[0], link[1]], [link[2], link[3]]]) entranceSide(a, c, z);

  // The solid outlines run part of the way into the bow fronts, so there is no pocket behind the glass to stand in.
  const { group, see } = finish([[134, 90], [170, 82], [200, 80], [180, 110], [215, 95], [170, 42], [185, 142], [135, 60]], z, 65);
  group.add(signs.mesh());
  return { group, solids: [[[...northStreet, [138.1, 100.4], ...inN.offset(0.5, 1)]], [[[133.3, 80.8], ...southStreet, ...inS.offset(0.5, 1)]], [isle.offset(0.5, 1).slice(1)], ...columns] as Poly[], floors: [], signs: signs.all, update: see };
}

let columns: Poly[] = [];
function within([x, y]: Pt, q: Pt[]) { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; }

/** Stone frame with tall windows, one or two storeys high. */
function shopfronts(p: Path, z: number, top: number, rows: number) {
  const n = Math.round(p.length / 5.4), w = p.length / n;
  for (let i = 0; i < n; i++) {
    const f = p.wall(i * w, (i + 1) * w, z), h = f.w / 2;
    face(m.card, f, oblong(-h, -4, h, top), [], 0, col.stone);
    for (let k = 0; k < rows; k++) {
      const a = k ? 5 : 0.35, c = k ? top - 0.9 : 4.2, win = oblong(-h + 0.5, a, h - 0.5, c);
      if (f.w < 4.4) continue; // bent round a corner
      face(m.card, f, win, [], 0.03, col.pane);
      outline(m.ink, f, win, 0.035);
      outline(m.fine, f, [[0, a], [0, c]], 0.035, false);
    }
    block(m.card, f, oblong(-h, -1, -h + 0.45, top - 0.3), 0, 0.3, col.stone);
  }
  skin(m.card, [[0.02, top - 0.65], [0.45, top - 0.5], [0.45, top - 0.05], [-0.2, top + 0.1]].map(([d, y]) => ({ pts: p.offset(d, 1.5), z: z + y })), col.stone, m.ink, [1, 2], true);
}

/** Folded wall: one pleat every 0.75 m, floor by floor, with tall windows let in here and there. The top edge follows the folds. */
function pleats(p: Path, z: number, floors: number[], tone: (k: number) => Color, deep: number) {
  const n = Math.round(p.length / 0.75), w = p.length / n;
  for (let j = 0; j < floors.length - 1; j++) {
    const z0 = z + floors[j] + (j ? 0.18 : 0), z1 = z + floors[j + 1];
    for (let i = 0; i < n; i++) {
      const a = p.at(i * w), b = p.at((i + 1) * w), k = (i + j) % 2 ? 0.3 : 0.7, c = p.at((i + k) * w, deep), t = tone(i);
      if (chance(Math.floor(i / 2), j * 5 + 1) < 0.2 && i % 2 === 0 && i < n - 1) { // a window two pleats wide
        const f = wall(a, p.at((i + 2) * w), 0);
        face(m.card, f, oblong(-f.w / 2, z0, f.w / 2, z1), [], 0.02, col.sky);
        outline(m.ink, f, oblong(-f.w / 2 + 0.05, z0, f.w / 2 - 0.05, z1), 0.03);
        i++;
        continue;
      }
      m.card.tri([...a, z0], [...c, z0], [...c, z1], t); m.card.tri([...a, z0], [...c, z1], [...a, z1], t);
      m.card.tri([...c, z0], [...b, z0], [...b, z1], t); m.card.tri([...c, z0], [...b, z1], [...c, z1], t);
      m.card.tri([...a, z1], [...c, z1], [...b, z1], t);
      if (!j) m.card.tri([...a, z0], [...b, z0], [...c, z0], t); // the underside shows from the street
      m.fine.line([...c, z0], [...c, z1]);
      const e = j === floors.length - 2 ? m.ink : m.fine;
      e.line([...a, z1], [...c, z1]); e.line([...c, z1], [...b, z1]);
    }
    if (j) skin(m.card, [[0, z0 - 0.2], [deep + 0.06, z0 - 0.18], [deep + 0.06, z0], [0, z0 + 0.02]].map(([d, y]) => ({ pts: p.offset(d, 1.5), z: y })), col.shade, m.ink, [1, 2], true);
  }
  // Tie the top of the folds back to the roof.
  skin(m.card, [{ pts: p.offset(0, 1.5), z: z + floors.at(-1)! }, { pts: p.offset(-0.6, 1.5), z: z + floors.at(-1)! }], col.roof, undefined, [], true);
}

/** Plain folded cladding, for walls that only show above the glass roofs. */
function screen(p: Path, z: number, z0: number, z1: number) {
  const n = Math.round(p.length / 1.5), w = p.length / n;
  for (let i = 0; i < n; i++) {
    const f = p.wall(i * w, (i + 1) * w, z);
    face(m.card, f, oblong(-f.w / 2, z0, f.w / 2, z1), [], 0, i % 2 ? col.brick : col.shade);
    m.ink.line(at(f, -f.w / 2, z1), at(f, f.w / 2, z1));
  }
}

/** Bow-fronted glass shops: black plinth, black fascia, a glass rail on top. */
function shops(p: Path, height: Height, signs: Signs) {
  const n = Math.round(p.length / 4.6), w = p.length / n, K = 8, bulge = (t: number) => 0.25 + 0.6 * Math.sin(t * Math.PI) ** 0.8;
  for (let i = 0; i < n; i++) {
    const z = height(...p.at((i + 0.5) * w, 1)), q = (k: number, y: number, more = 0) => [...p.at((i + k / K) * w, bulge(k / K) + more), z + y];
    for (let k = 0; k < K; k++) {
      const band = (y0: number, y1: number, d: number, sheet: Sheet, c: Color) => { sheet.tri(q(k, y0, d), q(k + 1, y0, d), q(k + 1, y1, d), c); sheet.tri(q(k, y0, d), q(k + 1, y1, d), q(k, y1, d), c); };
      band(-1, 0.55, 0.08, m.card, col.black);
      band(0.5, 4.0, 0, m.card, col.pane);
      band(3.95, 4.95, 0.1, m.card, col.black);
      band(4.95, 5.95, 0.04, m.glass, col.clear);
      m.card.tri(q(k, 4.95, 0.1), q(k + 1, 4.95, 0.1), [...p.at((i + (k + 1) / K) * w), z + 4.95], col.black);
      m.card.tri(q(k, 4.95, 0.1), [...p.at((i + (k + 1) / K) * w), z + 4.95], [...p.at((i + k / K) * w), z + 4.95], col.black);
      m.card.tri(q(k, 0.55, 0.08), q(k + 1, 0.55, 0.08), q(k + 1, 0.55), col.black); m.card.tri(q(k, 0.55, 0.08), q(k + 1, 0.55), q(k, 0.55), col.black);
      for (const [y, d] of [[0.55, 0.085], [3.95, 0.105], [4.95, 0.105], [5.95, 0.045]]) m.ink.line(q(k, y, d), q(k + 1, y, d));
      m.fine.line(q(k, 0.55, 0.01), q(k, 3.95, 0.01));
    }
    const g = p.wall(i * w, (i + 1) * w, z);
    if (g.w > w * 0.97) signs.add({ f: g, room: g.w - 1, size: 0.56, z: 4.45, d: 0.125, color: col.rib, bow: (s) => bulge(Math.max(0, Math.min(1, s / g.w + 0.5))) });
    // A white square sign, end-on.
    const f = p.wall(i * w - 0.5, i * w + 0.5, z), sign: Frame = { o: at(f, 0, 0, 0.85).slice(0, 2) as Pt, t: f.n, n: [-f.t[0], -f.t[1]], z };
    block(m.card, sign, oblong(-0.42, 3.98, 0.42, 4.82), -0.05, 0.05, col.rib, true);
    outline(m.ink, sign, oblong(-0.42, 3.98, 0.42, 4.82), 0.055);
  }
}

/** White quilted walls: small diamonds, with a row of tall points under the roof. */
function quilt(p: Path, z: number) {
  const n = Math.round(p.length / 1.25), w = p.length / n, H = 0.72, top = 10.9, slots: number[] = [];
  for (let s = 7.5; s < p.length - 2; s += 7.5) slots.push(s);
  for (let i = 0; i < Math.ceil(p.length / 2.5); i++) { const l = p.length / Math.ceil(p.length / 2.5), f = p.wall(i * l, (i + 1) * l, z); face(m.card, f, oblong(-f.w / 2, 2, f.w / 2, top), [], 0, col.white); }
  for (let j = 0; j < 7; j++) for (let i = 0; i <= n; i++) {
    const s = (i + (j % 2 ? 0.5 : 0)) * w, y = 5.0 + j * H;
    if (s < w || s > p.length - w) continue;
    if (!slots.some((c) => Math.abs(c - s) < 0.45 + w * 0.43 && y - H < 7.6)) diamond(p, s, w * 0.86, [y - H * 0.86, y, y + H * 0.86], 0.13, 1, col.rib, z, 0.012);
  }
  for (const s of slots) { const f = p.wall(s - 0.45, s + 0.45, z); face(m.card, f, oblong(-0.4, 5.3, 0.4, 7.5), [], 0.03, col.black); outline(m.ink, f, oblong(-0.4, 5.3, 0.4, 7.5), 0.035); }
  for (let i = 1; i < n - 1; i++) { // tall points
    const s = i * w, a = [...p.at(s - w * 0.42, 0.01), z + top - 0.05], c = [...p.at(s + w * 0.42, 0.01), z + top - 0.05], tip = [...p.at(s, 0.1), z + 9.35];
    m.card.tri(a, tip, c, col.rib); m.fine.line(a, tip); m.fine.line(tip, c);
  }
}

/** Three greys of granite in a chevron, laid to the slope. */
function zigzag(hall: Pt[], inside: (q: Pt) => boolean, height: Height) {
  const u: Pt = [0.989, -0.148], v: Pt = [0.148, 0.989], S = 1.1, T = 0.6;
  const p = (a: number, b: number): Pt => [133 + u[0] * a + v[0] * b, 85 + u[1] * a + v[1] * b], up = (q: Pt) => [...q, height(...q) + 0.12];
  const near = (q: Pt) => inside(q) || hall.some((h, i) => distance(q, [h, hall[(i + 1) % hall.length]]) < 1.2) || ISLAND.some((h, i) => distance(q, [h, ISLAND[(i + 1) % ISLAND.length]]) < 1.2);
  for (let i = -10; i < 98; i++) for (let j = -36; j < 82; j++) {
    const a = i * S, b = j * T, fold = i % 2 ? 0.55 : 0, next = i % 2 ? 0 : 0.55;
    if (!near(p(a + S / 2, b + 0.6))) continue;
    const c = col.floor[(((j % 4) + 4) % 4) % 3], q = [up(p(a, b + fold)), up(p(a + S, b + next)), up(p(a + S, b + next + T)), up(p(a, b + fold + T))];
    m.card.tri(q[0], q[1], q[2], c); m.card.tri(q[0], q[2], q[3], c);
  }
}

/** The ceiling: one diagonal net. Glass where the sky is above it, glowing panels where the casino is. */
function roofs(hall: Pt[], upper: Pt[], inside: (q: Pt) => boolean, z: number) {
  const D = 1.7, u: Pt = [0.989, -0.148], v: Pt = [0.148, 0.989], p = (i: number, j: number): Pt => [170 + ((i + j) * u[0] + (i - j) * v[0] * 0.8) * D, 92 + ((i + j) * u[1] + (i - j) * v[1] * 0.8) * D];
  const walls: Pt[][] = [[...hall, hall[0]], [...ISLAND, ISLAND[0]]];
  const over = (q: Pt) => within(q, upper);
  const lift = (q: Pt) => { const d = Math.min(...walls.map((l) => distance(q, l))); return inside(q) ? Math.sqrt(Math.min(1, d / 9)) : 0; };
  const tall = (q: Pt) => 10.7 + (over(q) ? 0.1 : 2.6 * lift(q) + Math.max(0, (q[0] - 200) * 0.06));
  const k3 = (q: Pt) => [...q, z + tall(q)];
  for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) {
    const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], c: Pt = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
    if (!inside(c) && !q.some(inside)) continue;
    const a = q.map(k3), s = over(c) ? m.glow : m.glass, t = over(c) ? col.glow : col.clear, lifted = over(c) ? a.map(([x, y, h]) => [x, y, h + 0.12]) : a;
    s.tri(lifted[0], lifted[1], lifted[2], t); s.tri(lifted[0], lifted[2], lifted[3], t);
    if (over(c)) { s.tri(lifted[0], lifted[2], lifted[1], t); s.tri(lifted[0], lifted[3], lifted[2], t); }
    beam(m.card, a[0], a[1], 0.075, col.rib); beam(m.card, a[0], a[3], 0.075, col.rib);
  }
}

/** Gold petal lamps on long rods. */
function lamps(z: number) {
  const mid = (a: Pt[], b: Pt[], n: number): Pt[] => { const p = new Path(a), q = new Path(b); return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = p.at(t * p.length), y = q.at(t * q.length); return [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2] as Pt; }); };
  const spots = [...mid(SOUTH_WALL.slice(1), ISLAND.slice(1, 8), 6), ...mid(NORTH_WALL.slice(2), [...ISLAND.slice(8), ISLAND[0]].reverse(), 6), plan(396, 442), plan(550, 412), plan(556, 385), plan(556, 440)];
  for (const [x, y] of spots) {
    const h = z + 7.4, A = 10, R = [0.12, 0.5, 0.78, 0.86, 0.74, 0.45, 0.1], Y = [-1, -0.75, -0.35, 0.05, 0.45, 0.8, 1], q = (i: number, j: number) => { const a = ((i + (j % 2) / 2) / A) * 2 * Math.PI, e = j % 2 ? 1.08 : 0.95; return [x + R[j] * e * Math.cos(a), y + R[j] * e * Math.sin(a), h + Y[j]]; };
    for (let j = 0; j < 6; j++) for (let i = 0; i < A; i++) {
      const o = j % 2, a = q(i, j), b = q(i + 1, j), c = q(i + o, j + 1), d = q(i + o + 1, j + 1);
      m.card.tri(a, b, c, (i + j) % 2 ? col.gold : col.bright); m.card.tri(b, d, c, col.gold);
      if (j > 0) m.fine.line(a, c);
    }
    m.ink.line([x, y, h + 1], [x, y, z + 11]);
  }
}

/** The way in from Harewood Street: stone piers under a deep lintel, with the name cut into it. */
function entrance(a: Pt, b: Pt, z: number, font: Font) {
  const f = wall(b, a, z), w = f.w / 2, D = 0.9;
  columns = [];
  block(m.card, f, oblong(-w - 0.6, 9.2, w + 0.6, 10.8), -1.6, D, col.stone, true);
  run(m.card, f, -w - 0.6, w + 0.6, [[D, 10.8], [-1.6, 10.8]], col.stone, m.ink, false);
  run(m.card, f, -w - 0.6, w + 0.6, [[-1.6, 9.2], [D, 9.2]], col.stone, m.ink, false);
  words(m.card, f, font, "VICTORIA GATE", 1.25, 0, 9.55, D + 0.02, col.black, 3);
  const piers = [-w + 0.4, -w * 0.62, -w * 0.18, w * 0.28, w * 0.62, w - 0.4];
  for (const s of piers) {
    block(m.card, f, oblong(s - 0.55, -1, s + 0.55, 9.2), -1.2, 0.5, col.stone, true);
    for (const e of [-0.55, 0.55]) m.ink.line(at(f, s + e, 0, 0.5), at(f, s + e, 9.2, 0.5));
    columns.push([[[-0.6, -1.25], [0.6, -1.25], [0.6, 0.55], [-0.6, 0.55]].map(([p, d]) => at(f, s + p, 0, d).slice(0, 2) as Pt)]);
  }
  // Glass over the doors, hung on bent steel that echoes the diamonds.
  for (let i = 0; i < piers.length - 1; i++) {
    const s0 = piers[i] + 0.55, s1 = piers[i + 1] - 0.55, g = [at(f, s0, 3.4, -0.3), at(f, s1, 3.4, -0.3), at(f, s1, 9.2, -0.3), at(f, s0, 9.2, -0.3)];
    m.glass.tri(g[0], g[1], g[2], col.clear); m.glass.tri(g[0], g[2], g[3], col.clear);
    block(m.card, f, oblong(s0, 3.1, s1, 3.55), -0.45, -0.15, col.black, true);
    const n = Math.max(2, Math.round((s1 - s0) / 1.4)), q = (s: number, y: number): P2 => [s0 + (s / n) * (s1 - s0), 3.55 + y * 5.65];
    for (let k = -2; k < n; k++) for (const sg of [1, -1]) for (let e = 0; e < 10; e++) {
      const c = (t: number) => (sg > 0 ? k + 2 * t ** 1.3 : k + 2 - 2 * t ** 1.3), [p0, p1] = [c(e / 10), c((e + 1) / 10)];
      if (Math.min(p0, p1) >= 0 && Math.max(p0, p1) <= n) m.ink.line(at(f, ...q(p0, e / 10), -0.28), at(f, ...q(p1, (e + 1) / 10), -0.28));
    }
  }
}
/** The two openings beside John Lewis. */
function entranceSide(a: Pt, b: Pt, z: number) {
  const f = wall(a, b, z), w = f.w / 2;
  block(m.card, f, oblong(-w, 9.6, w, 10.8), -0.6, 0.4, col.stone, true);
  run(m.card, f, -w, w, [[-0.6, 9.6], [0.4, 9.6]], col.stone, m.ink, false);
  run(m.card, f, -w, w, [[0.4, 10.8], [-0.6, 10.8]], col.stone, m.ink, false);
  for (const s of [-w + 0.4, w - 0.4]) { drum(m.card, at(f, s, 0, -0.1).slice(0, 2) as Pt, z - 4, z + 9.6, 0.35, 0.35, col.stone, 10); columns.push([[[-0.4, -0.5], [0.4, -0.5], [0.4, 0.3], [-0.4, 0.3]].map(([p, d]) => at(f, s + p, 0, d).slice(0, 2) as Pt)]); }
}

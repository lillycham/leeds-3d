// Leeds Corn Exchange, Cuthbert Brodrick, 1861-63.
// Plan and heights come from the map and the lidar. Its parts follow photographs and the listing.
// Inside, see cornhall.ts. The dome is set by the size of that room, and agrees with the lidar.
// Guessed: the number of bays (48, from spacing in photos), the porch arches (5) and the chimneys (8).
import { Color, Group, LineSegments, Mesh, type PerspectiveCamera, Vector3 } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import { Sheet } from "../city/mesh.ts";
import { Letters } from "../city/letters.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import { inRing } from "../move/walls.ts";
import { fineInk, glass, ink, paper } from "../paper.ts";
import { cornHall, GLASS, ROOM, type Shell } from "./cornhall.ts";
import type { Landmark } from "./index.ts";
import { arch, at, block, clockHands, diamond, disc, drum, face, type Frame, oblong, outline, type P2, type Ring, run, sides, skin, wall } from "./kit.ts";

const BAYS = 48;
const CENTRE: Pt = [70.99, -163.18], LONG = 27, SHORT = 20.66, TURN = -0.505;
/** Compass bearings, anticlockwise from east, of what stands on the parapet. */
const WEST = Math.PI, NORTH = 1.69, ARMS = 2.36, CROWN_STREET = 0.82;

// Heights above the porch floor's foot.
const Z = { sill: 1.35, spring: 3.6, course: 5.7, floor2: 6.1, sill2: 6.4, spring2: 8.65, frieze: 10.55, dentil: 11.35, cornice: 11.75, eaves: 12.15, parapet: 13.05 };
const HALF = 0.85, INNER = 0.62;
const DOME = { inset: 7.3, z: 12.3, rise: 12.4 };
/** Turns a place in the dome of the room, 0 in the middle to 1 at the wall, into the same place on the slates. */
const slates = (k: number) => (k * ROOM.a) / (LONG - DOME.inset), CROWN = slates(GLASS.crown);
const PORCH = { r: 5.1, arches: 5, floor: 0.45, spring: 3.55, half: 1.0, top: 5.5 };

const col = {
  stone: new Color("#dfcfb2"), cut: new Color("#e5d7bd"), trim: new Color("#d6c6a8"), slate: new Color("#b4b3ab"), lead: new Color("#c4c0b2"),
  pane: new Color("#98a5a2"), sash: new Color("#f6f1e2"), floor: new Color("#e6dcc4"), white: new Color("#ffffff"),
};

const oval = (a: number, out = 0, k = 1): Pt => {
  const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(c / LONG, s / SHORT);
  const u = LONG * c * k + (c / LONG / l) * out, v = SHORT * s * k + (s / SHORT / l) * out;
  return [CENTRE[0] + u * Math.cos(TURN) - v * Math.sin(TURN), CENTRE[1] + u * Math.sin(TURN) + v * Math.cos(TURN)];
};
const angleOf = (bearing: number) => Math.atan2(Math.sin(bearing - TURN) / SHORT, Math.cos(bearing - TURN) / LONG);

/** Oval angles that cut the wall into equal bays, the first one centred on the west porch. */
const corners = (() => {
  const N = 4800, start = angleOf(WEST), along = [0];
  for (let i = 1; i <= N; i++) {
    const p = oval(start + ((i - 1) / N) * 2 * Math.PI), q = oval(start + (i / N) * 2 * Math.PI);
    along.push(along[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  return Array.from({ length: BAYS }, (_, b) => {
    const want = (((b - 0.5 + BAYS) % BAYS) / BAYS) * along[N];
    return start + (along.findIndex((l) => l >= want) / N) * 2 * Math.PI;
  });
})();
const bayAt = (bearing: number) => {
  const p = oval(angleOf(bearing));
  let best = 0, d = Infinity;
  for (let b = 0; b < BAYS; b++) {
    const q = oval(corners[b]), r = oval(corners[(b + 1) % BAYS]), e = Math.hypot((q[0] + r[0]) / 2 - p[0], (q[1] + r[1]) / 2 - p[1]);
    if (e < d) { d = e; best = b; }
  }
  return best;
};

export function cornExchange(_: Building, height: Height, roman: Font, city: City): Landmark {
  const m = new Sheet(), line = new Sheet(), fine = new Sheet(), roof = new Sheet(), near = new Sheet(), g = new Group();
  const west = 0, north = bayAt(NORTH), arms = bayAt(ARMS), side = bayAt(CROWN_STREET);
  const bays = corners.map((a, i) => wall(oval(a), oval(corners[(i + 1) % BAYS]), 0));
  const z0 = (height(...bays[west].o) + height(...bays[north].o)) / 2;
  for (const f of bays) f.z = z0;
  const ring = (out: number, z: number): Ring => ({ pts: corners.map((a) => oval(a, out)), z: z0 + z });

  bays.forEach((f, i) => {
    const door = i === west || i === north || i === side;
    storey(m, line, fine, f, -2, Z.course, door ? PORCH.floor - 0.03 : Z.sill, Z.spring, door); // the doorstep lies just under the floor
    storey(m, line, fine, f, Z.floor2, Z.frieze, Z.sill2, Z.spring2, false);
    // A rosette over each pier, and the frieze: garlands hung between ox skulls.
    const pier = { ...f, o: at(f, -f.w / 2, 0).slice(0, 2) as Pt };
    block(m, pier, disc(0, 10.02, 0.33, 12), 0, 0.12, col.trim);
    outline(fine, pier, disc(0, 10.02, 0.33, 12), 0.125);
    outline(fine, pier, disc(0, 10.02, 0.12, 8), 0.125);
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; fine.line(at(pier, 0.12 * Math.cos(a), 10.02 + 0.12 * Math.sin(a), 0.125), at(pier, 0.33 * Math.cos(a), 10.02 + 0.33 * Math.sin(a), 0.125)); }
    if (!lettered(i, arms) || i === firstBay(arms)) block(m, pier, [[-0.1, 10.72], [0.1, 10.72], [0.2, 11.15], [-0.2, 11.15]], 0, 0.16, col.trim);
    if (!lettered(i, arms)) for (const drop of [0.32, 0.42])
      outline(fine, f, Array.from({ length: 9 }, (_, k): P2 => { const x = k / 4 - 1; return [x * (f.w / 2 - 0.2), 11.15 - drop * (1 - x * x)]; }), 0.05, false);
    for (let k = 0; k < 8; k++) { const s = ((k + 0.5) / 8 - 0.5) * f.w; block(m, f, oblong(s - 0.1, Z.dentil + 0.05, s + 0.1, Z.cornice), 0.1, 0.34, col.trim); }
  });

  // Mouldings run right round the oval.
  // The plinth stops at each door.
  const plinth: [d: number, z: number][] = [[0.16, -2], [0.16, 1.05], [0.3, 1.1], [0.3, 1.25], [0, 1.3]], ways = [west, north, side].sort((a, b) => a - b);
  ways.forEach((d, i) => {
    const to = ways[(i + 1) % 3], n = (to - d - 1 + BAYS) % BAYS, part = Array.from({ length: n + 1 }, (_, k) => corners[(d + 1 + k) % BAYS]);
    skin(m, plinth.map(([o, z]): Ring => ({ pts: part.map((a) => oval(a, o)), z: z0 + z })), col.trim, line, [2, 3], true);
    const f = bays[d], w = f.w / 2;
    run(m, f, -w, -HALF, plinth, col.trim, line); run(m, f, HALF, w, plinth, col.trim, line);
  });
  skin(m, [ring(0, Z.course), ring(0.22, Z.course + 0.08), ring(0.22, Z.floor2 - 0.05), ring(0, Z.floor2)], col.trim, line, [1, 2]);
  skin(m, [ring(0, Z.frieze - 0.12), ring(0.12, Z.frieze - 0.08), ring(0.12, Z.frieze), ring(0, Z.frieze), ring(0, Z.dentil), ring(0.1, Z.dentil), ring(0.1, Z.cornice)], col.trim, line, [1, 4]);
  skin(m, [ring(0.1, Z.cornice), ring(0.62, Z.cornice), ring(0.85, Z.eaves - 0.1), ring(0.85, Z.eaves), ring(0.05, Z.eaves + 0.05), ring(0.05, Z.parapet), ring(-0.4, Z.parapet), ring(-0.4, DOME.z - 0.4)], col.trim, line, [1, 2, 3, 5, 6]);

  // Lead gutter, then the slate dome. Inside the iron crown the north half is glass.
  const shell = (k: number): Ring => ({ pts: corners.map((a) => { const q = 1 - DOME.inset / LONG; return oval(a, 0, k * q); }), z: z0 + DOME.z + DOME.rise * Math.sqrt(Math.max(0, 1 - k * k)) });
  skin(m, [ring(-0.4, DOME.z - 0.2), { ...shell(1), z: z0 + DOME.z - 0.2 }], col.lead);
  const [high, low] = GLASS.panel.map(slates), ks = [1, 0.985, 0.95, 0.9, low, (low * 2 + high) / 3, (low + high * 2) / 3, high, CROWN], lower = ks.map(shell);
  // Glass in the crown, and in a panel to the north. The corners of the bays are the corners of the panel too.
  const facing = (i: number) => { const a = corners[i], b = corners[(i + 1) % BAYS], t = (a + (b < a ? b + 2 * Math.PI : b)) / 2; return ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); };
  const panel = (i: number, j: number) => j >= 4 && j < 7 && facing(i) > GLASS.from && facing(i) < GLASS.to;
  skin(m, [{ ...lower[0], z: z0 + DOME.z - 0.4 }, ...lower], (i, j) => (panel(i, j - 1) ? [roof, col.white] : [m, col.slate]), fine, [2, 3, 4, 5, 8]);
  const upper = [CROWN, 0.55, 0.42, 0.28, 0.14, 0.02].map(shell);
  skin(roof, upper, col.white, line, [0]);
  for (let i = 0; i < BAYS; i++) for (let j = 0; j < upper.length - 1; j++) {
    line.line([...upper[j].pts[i], upper[j].z + 0.02], [...upper[j + 1].pts[i], upper[j + 1].z + 0.02]);
    line.line([...upper[j].pts[i], upper[j].z + 0.02], [...upper[j].pts[(i + 1) % BAYS], upper[j].z + 0.02]);
  }
  crown(line, z0);

  // Chimneys behind the parapet.
  for (let k = 0; k < 8; k++) {
    const f = bays[(3 + k * 6) % BAYS], back: Frame = { ...f, o: at(f, 0, 0, -2.6).slice(0, 2) as Pt };
    block(m, back, oblong(-0.85, DOME.z - 0.3, 0.85, 14.5), -0.4, 0.4, col.stone, true);
    block(m, back, oblong(-1, 14.5, 1, 14.75), -0.55, 0.55, col.trim, true);
    outline(line, back, oblong(-1, 14.5, 1, 14.75), 0.56);
    m.cap([[[-1, -0.55], [-1, 0.55], [1, 0.55], [1, -0.55]].map(([s, d]) => at(back, s, 0, d).slice(0, 2) as Pt)], z0 + 14.75, col.trim);
    for (const s of [-0.5, 0, 0.5]) drum(m, at(back, s, 0).slice(0, 2) as Pt, z0 + 14.75, z0 + 15.4, 0.17, 0.13, col.trim, 8);
  }

  for (const b of [west, north, arms]) crest(m, line, fine, bays[b], b === west);
  const clock = clockHands(bays[west], Z.parapet + 1.4, 0.25, 1);
  g.add(clock.group);

  inscription(fine, m, roman, bays, arms);
  const pole = bays[(BAYS - 4) % BAYS];
  drum(m, at(pole, 0, 0, -0.9).slice(0, 2) as Pt, z0 + 12, z0 + 21, 0.09, 0.05, col.sash, 6);

  const plan = (u: number, v: number): Pt => [CENTRE[0] + u * Math.cos(TURN) - v * Math.sin(TURN), CENTRE[1] + u * Math.sin(TURN) + v * Math.cos(TURN)];
  const outside = (k: number): Shell => ({ k, ...shell(slates(k)) }), whole = corners.map((a) => oval(a));
  const hall = cornHall({ card: m, ink: line, near, fine, glass: roof }, plan, z0, [bays[west], bays[north], bays[side]], corners, outside, city.shops.filter((s) => !s.area && inRing(...s.at, whole)), new Letters(roman));
  g.add(hall.clock.group);
  const solids: Poly[] = hall.solids, floors: Landmark["floors"] = [...hall.floors];
  steps(m, line, bays[side], floors);
  for (const b of [west, north]) porch(m, line, bays[b], solids, floors);

  const body = new Mesh(m.mesh(), paper);
  body.castShadow = body.receiveShadow = true;
  const detail = new Group().add(new LineSegments(fine.edges(), fineInk), new Mesh(near.mesh(), paper));
  g.add(body, new Mesh(roof.mesh(), glass), new LineSegments(line.edges(), ink), detail);
  const middle = new Vector3(CENTRE[0], z0 + 8, -CENTRE[1]);
  return {
    group: g, solids, floors, ways: hall.ways, pits: hall.pits, rails: hall.rails, rooms: hall.rooms,
    update(camera: PerspectiveCamera, now: Date) {
      // Fine ink turns to mud from far off, so it is only there close up.
      detail.visible = camera.position.distanceTo(middle) * Math.tan((camera.fov * Math.PI) / 360) < 75;
      clock.set(now); hall.clock.set(now);
    },
  };
}

/** One bay of one storey: diamond-cut stone round a window set back in two steps. */
function storey(m: Sheet, line: Sheet, fine: Sheet, f: Frame & { w: number }, z0: number, z1: number, sill: number, spring: number, door: boolean) {
  const w = f.w / 2, outer = arch(0, HALF, sill, spring), inner = arch(0, INNER, sill, spring);
  face(m, f, oblong(-w, z0, w, z1), [outer], 0, col.stone);
  sides(m, f, outer, -0.22, 0, col.trim, true);
  face(m, f, outer, [inner], -0.22, col.stone);
  sides(m, f, inner, -0.45, -0.22, col.trim, true);
  outline(line, f, outer, 0.005);
  outline(fine, f, inner, -0.215);

  if (door) {
    // The doors stand open. Only the light over them is glazed.
    face(m, f, arch(0, INNER, spring - 0.06, spring), [], -0.45, col.pane); face(m, f, arch(0, INNER, spring - 0.06, spring), [], -0.46, col.pane, true);
    outline(fine, f, [[-INNER, spring - 0.06], [INNER, spring - 0.06]], -0.44, false);
  } else {
    face(m, f, inner, [], -0.45, col.sash);
    const mid = (sill + spring + INNER) / 2, r = INNER - 0.09;
    face(m, f, oblong(-r, sill + 0.1, r, mid - 0.04), [], -0.44, col.pane);
    face(m, f, arch(0, r, mid + 0.04, spring), [], -0.44, col.pane);
  }

  // Voussoirs round the head.
  const R = HALF + 0.45, n = 11;
  const ringAt = (r: number, k: number): P2 => [r * Math.cos((k / n) * Math.PI), spring + r * Math.sin((k / n) * Math.PI)];
  for (let k = 0; k < n; k++) {
    const c: [P2, P2, P2, P2] = [ringAt(HALF + 0.02, k), ringAt(R, k), ringAt(R, k + 1), ringAt(HALF + 0.02, k + 1)];
    diamond(m, f, c, 0.09, col.cut);
    outline(fine, f, c, 0.008);
  }
  // Courses of diamond-cut blocks fill what is left on each side.
  const from = Math.max(z0, 1.35), H = 0.42, rows = Math.floor((z1 - from - 0.1) / H), h = (z1 - from - 0.1) / rows;
  for (let r = 0; r < rows; r++) {
    const a = from + r * h, b = a + h;
    const lo = Math.max(0, a - spring), clear = a - spring >= R ? 0 : b <= spring ? HALF + 0.02 : Math.sqrt(R * R - lo * lo);
    const len = w - clear;
    if (len < 0.18) continue;
    const k = Math.max(1, Math.round(len / 0.66));
    for (let q = 0; q < k; q++) for (const sg of [-1, 1]) {
      const p0 = clear + (len * q) / k, p1 = clear + (len * (q + 1)) / k, [s0, s1] = sg > 0 ? [p0, p1] : [-p1, -p0];
      const c = oblong(s0, a, s1, b) as [P2, P2, P2, P2];
      diamond(m, f, c, 0.07, col.cut);
      outline(fine, f, c, 0.008);
    }
  }
}

/** The iron cresting: two tiers of hoops standing on the dome. */
function crown(ink: Sheet, z0: number) {
  const q = 1 - DOME.inset / LONG, k = CROWN * q, z = z0 + DOME.z + DOME.rise * Math.sqrt(1 - CROWN ** 2), n = 120;
  const p = (i: number) => oval((i / n) * 2 * Math.PI, 0, k);
  for (let i = 0; i < n; i++) {
    const a = p(i), b = p(i + 1), mix = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const tier of [0, 0.62]) for (let s = 0; s < 6; s++) {
      const hoop = (x: number) => [...mix(0.5 - 0.42 * Math.cos((x / 6) * Math.PI)), z + tier + 0.58 * Math.sin((x / 6) * Math.PI)];
      ink.line(hoop(s), hoop(s + 1));
    }
    ink.line([...a, z], [...a, z + 1.15]);
    ink.line([...a, z + 0.6], [...b, z + 0.6]);
  }
}

/** A carved roundel between scrolls, on the parapet. */
function crest(m: Sheet, line: Sheet, fine: Sheet, f: Frame, clock: boolean) {
  block(m, f, oblong(-3.6, Z.parapet - 0.2, 3.6, Z.parapet + 0.25), -0.35, 0.12, col.trim, true);
  const zc = Z.parapet + 1.4;
  for (const sg of [-1, 1]) for (const [s, z, r] of [[1.55, 0.95, 0.62], [2.35, 0.62, 0.44], [3.0, 0.45, 0.3]] as const) {
    const c = disc(sg * s, Z.parapet + z, r, 14);
    block(m, f, c, -0.25, 0.08, col.stone, true);
    outline(line, f, c, 0.09);
    // The curl of the scroll.
    outline(fine, f, Array.from({ length: 15 }, (_, k): P2 => { const a = sg * (k * 0.8 + 1), q = r * (1 - k / 16) * 0.85; return [sg * s + q * Math.cos(a), Z.parapet + z + q * Math.sin(a)]; }), 0.09, false);
  }
  block(m, f, disc(0, zc, 1.3, 24), -0.3, 0.15, col.stone, true);
  outline(line, f, disc(0, zc, 1.3, 24), 0.16);
  block(m, f, disc(0, zc, 1.0, 24), 0.1, 0.22, clock ? col.sash : col.trim);
  outline(line, f, disc(0, zc, 1.0, 24), 0.23);
  if (clock) for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    line.line(at(f, 0.78 * Math.cos(a), zc + 0.78 * Math.sin(a), 0.23), at(f, 0.93 * Math.cos(a), zc + 0.93 * Math.sin(a), 0.23));
  } else { // the city arms, very much simplified: a shield
    const shield: P2[] = [[0, zc - 0.62], [0.42, zc - 0.2], [0.45, zc + 0.45], [-0.45, zc + 0.45], [-0.42, zc - 0.2]];
    block(m, f, shield, 0.2, 0.32, col.stone);
    outline(line, f, shield, 0.33);
  }
}

// The words sit in the frieze between the arms and the clock. Seen from outside, bays run left to right.
const WORDS = "CORN EXCHANGE", SPAN = 3;
const firstBay = (arms: number) => arms + Math.floor((BAYS - arms - SPAN) / 2);
const lettered = (i: number, arms: number) => i >= firstBay(arms) && i < firstBay(arms) + SPAN;

function inscription(fine: Sheet, m: Sheet, font: Font, bays: (Frame & { w: number })[], arms: number) {
  const first = firstBay(arms), total = bays.slice(first, first + SPAN).reduce((s, f) => s + f.w, 0), size = 0.62, dark = new Color("#8d7b5c");
  [...WORDS].forEach((c, i) => {
    let along = ((i + 0.5) / WORDS.length) * (total - 0.8) + 0.4, b = first;
    while (along > bays[b].w) along -= bays[b++].w;
    const f = bays[b], s = along - f.w / 2;
    for (const shape of font.generateShapes(c, size)) {
      const { shape: o, holes } = shape.extractPoints(5);
      const wide = Math.max(...o.map((p) => p.x)) / 2;
      const move = (r: { x: number; y: number }[]) => r.map((p): P2 => [s + p.x - wide, 10.76 + p.y]);
      face(m, f, move(o), holes.map(move), 0.03, dark);
      outline(fine, f, move(o), 0.032);
    }
  });
}

/** Three half-round steps up to the small door on Crown Street. */
function steps(m: Sheet, line: Sheet, f: Frame, floors: Landmark["floors"]) {
  [1.9, 1.55, 1.2].forEach((r, k) => {
    const z = f.z + ((k + 1) * PORCH.floor) / 3, round = Array.from({ length: 15 }, (_, i): Pt => { const a = (i / 14 - 0.5) * Math.PI; return at(f, r * Math.sin(a), 0, r * Math.cos(a)).slice(0, 2) as Pt; });
    const pts = [at(f, -r, 0, -0.4).slice(0, 2) as Pt, ...round, at(f, r, 0, -0.4).slice(0, 2) as Pt]; // back into the curve of the wall
    skin(m, [{ pts, z: f.z - 1.5 }, { pts, z }], col.floor, line, [1], true);
    m.cap([pts], z, col.floor);
    floors.push({ poly: [pts], z });
  });
}

/** A single-storey half-round porch: open arches, a Tuscan column on each pier. */
function porch(m: Sheet, line: Sheet, f: Frame, solids: Poly[], floors: Landmark["floors"]) {
  const { r, arches, floor, spring, half, top } = PORCH;
  const bend = (a: number, q: number): Pt => at(f, q * Math.sin(a), 0, q * Math.cos(a)).slice(0, 2) as Pt;
  const turn = Array.from({ length: arches + 1 }, (_, i) => (i / arches - 0.5) * Math.PI);
  // The wall behind curves away, so everything runs back past the half round, into the stone.
  const BACK = 1.4, tail = (q: number, sg: number) => at(f, sg * q, 0, -BACK).slice(0, 2) as Pt;
  const arc = (q: number, n = 20): Pt[] => [tail(q, -1), ...Array.from({ length: n + 1 }, (_, i) => bend((i / n - 0.5) * Math.PI, q)), tail(q, 1)];
  const post = (q: number) => [tail(q, -1), ...turn.map((a) => bend(a, q)), tail(q, 1)];

  for (let i = 0; i < arches; i++) {
    const out = wall(bend(turn[i], r), bend(turn[i + 1], r), f.z), w = out.w / 2, hole = arch(0, half, floor - 0.03, spring); // its sill lies under the floor
    face(m, out, oblong(-w, floor - 0.1, w, top), [hole], 0, col.stone);
    face(m, out, oblong(-w, floor - 0.1, w, top), [hole], -0.45, col.stone, true);
    sides(m, out, hole, -0.45, 0, col.trim, true);
    outline(line, out, hole, 0.01);
    outline(line, out, arch(0, half + 0.22, spring, spring).slice(2), 0.01, false);
  }

  // The stretch of wall between the last arch and the building, on each side.
  for (const out of [wall(tail(r, -1), bend(turn[0], r), f.z), wall(bend(turn[arches], r), tail(r, 1), f.z)]) {
    const w = out.w / 2;
    face(m, out, oblong(-w, floor - 0.1, w, top), [], 0, col.stone);
    face(m, out, oblong(-w, floor - 0.1, w, top), [], -0.45, col.stone, true);
  }

  // Steps and floor, with something for a walker to stand on.
  [0.9, 0.6, 0.3].forEach((extra, k) => {
    const z = ((k + 1) * floor) / 3, pts = arc(r + 0.35 + extra);
    skin(m, [{ pts, z: f.z - 1.5 }, { pts, z: f.z + z }], col.floor, line, [1], true);
    m.cap([pts], f.z + z, col.floor);
    floors.push({ poly: [pts], z: f.z + z });
  });

  turn.forEach((a, i) => {
    const p = bend(i === 0 ? a + 0.09 : i === arches ? a - 0.09 : a, r + 0.33);
    drum(m, p, f.z + floor, f.z + 1.25, 0.46, 0.46, col.trim, 8);
    drum(m, p, f.z + 1.25, f.z + 1.42, 0.42, 0.36, col.trim);
    drum(m, p, f.z + 1.42, f.z + 4.85, 0.33, 0.28, col.stone, 12);
    drum(m, p, f.z + 4.85, f.z + 5.1, 0.3, 0.44, col.trim);
    solids.push([[[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]].map(([x, y]): Pt => [p[0] + x, p[1] + y])]);
    const q = bend(a * 0.97, r - 0.2);
    solids.push([[[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]].map(([x, y]): Pt => [q[0] + x, q[1] + y])]);
    // Finials.
    const e = bend(a * 0.96, r + 0.1);
    drum(m, e, f.z + 6.05, f.z + 6.85, 0.26, 0.22, col.trim, 8);
    drum(m, e, f.z + 6.85, f.z + 7.1, 0.12, 0.27, col.stone, 8);
    drum(m, e, f.z + 7.1, f.z + 7.55, 0.27, 0.02, col.stone, 8);
  });

  const lip = (q: number, z: number): Ring => ({ pts: post(q), z: f.z + z });
  skin(m, [lip(r - 0.45, 5.1), lip(r + 0.75, 5.1), lip(r + 0.75, 5.6), lip(r + 1, 5.75), lip(r + 1, 5.95), lip(r + 0.3, 6.05), lip(r + 0.3, 6.4), lip(r - 0.05, 6.4), lip(r - 0.05, 6.05)], col.trim, line, [1, 2, 4, 6], true);
  m.cap([post(r + 0.2)], f.z + 6.06, col.lead);
  m.cap([post(r)], f.z + 5.3, col.sash, true);
  // Ironwork on the balcony.
  for (let i = 0; i < arches; i++) {
    const a = bend(turn[i], r + 0.12), b = bend(turn[i + 1], r + 0.12), n = 14;
    for (let k = 0; k <= n; k++) { const p: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; line.line([...p, f.z + 6.4], [...p, f.z + 6.85]); }
    line.line([...a, f.z + 6.85], [...b, f.z + 6.85]);
  }
}

// OSM (and lidar, once we have it) in, public/city.json out.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BBOX } from "./area.ts";
import { area, inPoly, meet, minus, rect, ringArea, strokes, trim, union, widen, type Poly, type Pt, type Ring } from "./geom.ts";
import { fitRoof, sample } from "./heights.ts";
import { align, raster } from "./lidar.ts";
import { HEIGHTS } from "./overrides.ts";
import { toGrid } from "./project.ts";
import { ARCADES, STREET_WIDTH, YARD_WIDTH } from "./streets.ts";
import { ATRIUM, TO_BRIGGATE } from "../src/landmarks/atrium.ts";
import type { Building, City, Roof, Street } from "../src/city/types.ts";

type Tags = Record<string, string>;
type El =
  | { type: "node"; id: number; lon: number; lat: number; tags?: Tags }
  | { type: "way"; id: number; nodes: number[]; tags?: Tags }
  | { type: "relation"; id: number; members: { type: string; ref: number; role: string }[]; tags?: Tags };

const els: El[] = JSON.parse(readFileSync("data/raw/osm.json", "utf8")).elements;

// Local frame: metres east and north of the middle of the board.
const [ex, ny] = toGrid((BBOX.w + BBOX.e) / 2, (BBOX.s + BBOX.n) / 2).map(Math.round);
const nodes = new Map<number, Pt>();
const ways = new Map<number, Extract<El, { type: "way" }>>();
for (const e of els) {
  if (e.type === "node") {
    const [x, y] = toGrid(e.lon, e.lat);
    nodes.set(e.id, [x - ex, y - ny]);
  } else if (e.type === "way") ways.set(e.id, e);
}
const [w, s] = toGrid(BBOX.w, BBOX.s), [e, n] = toGrid(BBOX.e, BBOX.n);
const board: City["board"] = [Math.ceil(w - ex) + 6, Math.ceil(s - ny) + 6, Math.floor(e - ex) - 6, Math.floor(n - ny) - 6];
const boardPoly = [rect(...board)];
const onBoard = ([x, y]: Pt) => x > board[0] && x < board[2] && y > board[1] && y < board[3];

const lineOf = (ids: number[]) => ids.map((i) => nodes.get(i)).filter((p): p is Pt => !!p);

/** Joins way pieces end to end into closed rings. */
function rings(ids: number[][]): Ring[] {
  const left = ids.map((i) => [...i]), done: Ring[] = [];
  while (left.length) {
    const r = left.pop()!;
    while (r[0] !== r.at(-1)) {
      const k = left.findIndex((p) => p[0] === r.at(-1) || p.at(-1) === r.at(-1));
      if (k < 0) break;
      const [p] = left.splice(k, 1);
      r.push(...(p[0] === r.at(-1) ? p : p.reverse()).slice(1));
    }
    if (r[0] === r.at(-1) && r.length > 3) done.push(lineOf(r.slice(0, -1)));
  }
  return done;
}

function shape(el: El): Poly[] {
  if (el.type === "way") return el.nodes[0] === el.nodes.at(-1) ? [[lineOf(el.nodes.slice(0, -1))]] : [];
  if (el.type !== "relation") return [];
  const get = (inner: boolean) =>
    rings(el.members.filter((m) => m.type === "way" && (m.role === "inner") === inner).flatMap((m) => ways.get(m.ref)?.nodes ?? []).length
      ? el.members.filter((m) => m.type === "way" && (m.role === "inner") === inner).map((m) => ways.get(m.ref)?.nodes).filter((x): x is number[] => !!x)
      : []);
  return minus(union(get(false).map((r) => [r])), get(true).map((r) => [r]));
}

// --- Buildings -------------------------------------------------------------

type Raw = { id: number; tags: Tags; polys: Poly[]; area: number; part: boolean };
const raw: Raw[] = [];
for (const el of els) {
  const t = el.tags;
  if (!t || el.type === "node") continue;
  const part = !!t["building:part"] && t["building:part"] !== "no";
  if (!part && (!t.building || t.building === "no" || t.building === "roof")) continue;
  if (t["building:part"] === "roof") continue;
  if (Number(t.layer ?? 0) < 0) continue; // shops mapped inside Trinity's lower floors
  const polys = meet(shape(el), boardPoly);
  const a = area(polys);
  if (a > 3) raw.push({ id: el.id, tags: t, polys, area: a, part });
}

// Parts first (they say more than the outline they sit in), then big before small.
// A shape mostly inside one we already have is a unit on another floor: drop it.
raw.sort((a, b) => Number(b.part) - Number(a.part) || b.area - a.area);
const kept: Raw[] = [];
let dropped = 0;
for (const r of raw) {
  const near = kept.filter((k) => overlaps(k.polys, r.polys)).flatMap((k) => k.polys);
  const rest = minus(r.polys, near).filter((p) => area([p]) > 4);
  if (area(rest) < r.area * 0.35) { dropped++; continue; }
  kept.push({ ...r, polys: rest, area: area(rest) });
}
function bounds(ps: Poly[]) {
  const pts = ps.flatMap((p) => p[0]);
  return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
}
function overlaps(a: Poly[], b: Poly[]) {
  const p = bounds(a), q = bounds(b);
  return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
}

// --- Streets and passages --------------------------------------------------

const streets: Street[] = [];
const arcades: City["arcades"] = [];
const yards: { line: Pt[]; w: number }[] = [];
const indoors = kept.filter((k) => /Trinity Leeds$|Market|Hall$/.test(k.tags.name ?? "") || k.tags.shop === "mall");
for (const el of els) {
  const t = el.tags;
  if (el.type !== "way" || !t?.highway || t.area === "yes") continue;
  const width = STREET_WIDTH[t.highway];
  if (!width) continue;
  const line = lineOf(el.nodes);
  if (line.length < 2 || !line.some(onBoard)) continue;
  const roofed = (t.covered && t.covered !== "no") || (t.tunnel && t.tunnel !== "no");
  const mid = line[Math.floor(line.length / 2)];
  const name = t.name ?? "";
  if (ARCADES[name] && roofed) {
    // Mapped paths run on to the middle of the next street. Glass only goes where there is a wall to hold it.
    const reach = ARCADES[name].w / 2 + 2;
    const glazed = trim(line, ([x, y], [nx, ny]) => [reach, -reach].some((d) => kept.some((k) => k.polys.some((p) => inPoly([x + nx * d, y + ny * d], p)))));
    if (glazed.length > 1) arcades.push({ name, line: glazed, ...ARCADES[name] });
  }
  else if (roofed) {
    if (indoors.some((k) => k.polys.some((p) => inPoly(mid, p)))) continue;
    if (!name && Number(t.layer ?? 0) !== 0) continue;
    yards.push({ line, w: t.highway === "service" || t.highway === "unclassified" ? 3.6 : YARD_WIDTH });
  } else if (Number(t.layer ?? 0) > 0 || t.indoor === "yes") continue;
  streets.push({ name, kind: t.highway, line, w: ARCADES[name] && roofed ? ARCADES[name].w : width, roofed: !!roofed });
}

yards.push(TO_BRIGGATE);
const arcadeCut = arcades.flatMap((a) => widen(a.line, a.w, 1));
const yardCut = yards.flatMap((y) => widen(y.line, y.w, 1.2));

const num = (v?: string) => { const x = parseFloat(v ?? ""); return Number.isFinite(x) ? x : undefined; };
const r2 = (x: number) => Math.round(x * 100) / 100;
const tidy = (ps: Poly[]) =>
  ps.filter((p) => area([p]) > 2).map((p) => p.map((r, i) => {
    const q = r.map(([x, y]) => [r2(x), r2(y)] as Pt).filter(([x, y], k, a) => { const b = a[(k + 1) % a.length]; return Math.hypot(x - b[0], y - b[1]) > 0.05; });
    return ringArea(q) > 0 === (i === 0) ? q : q.reverse(); // outer rings turn left, holes turn right
  }));

const dsm = await raster("data/raw/dsm.tif"), dtm = await raster("data/raw/dtm.tif");
const nudge = dsm && dtm ? align(kept.filter((k) => k.area > 150).flatMap((k) => k.polys), (x, y) => dsm(x + ex, y + ny)) : undefined;
if (nudge) console.log(`lidar nudge ${nudge.dx.toFixed(2)}, ${nudge.dy.toFixed(2)} m, mean drop at walls ${nudge.score.toFixed(1)} m`);
const surface = (x: number, y: number) => dsm!(x + ex + nudge!.dx, y + ny + nudge!.dy);
const terrain = (x: number, y: number) => dtm!(x + ex + nudge!.dx, y + ny + nudge!.dy);

const mismatches: string[] = [];
const buildings: Building[] = kept.map((k) => {
  const t = k.tags;
  const levels = num(t["building:levels"]);
  const seed = (k.id * 2654435761 % 2 ** 32) / 2 ** 32;
  const tagged = num(t.height);
  // Stand-ins until the lidar is here. src says which kind of number each one is.
  const guess = HEIGHTS[k.id] ?? (t.building === "hut" ? 2.6 : k.area < 40 ? 4 : 11 + seed * 5);
  const said = tagged ?? (levels ? levels * 3.6 + 0.8 : undefined);
  let h = said ?? guess, src: Building["src"] = tagged ? "tag" : levels ? "levels" : "guess", roof: Roof = { kind: "flat" };
  const polys = minus(k.polys, t.name === "Trinity Leeds" ? [...arcadeCut, [ATRIUM]] : arcadeCut);
  if (nudge && t.building !== "hut") {
    // Base is the lowest ground on the outline, so walls always reach the street.
    const base = Math.min(...polys.flatMap((p) => p[0]).map(([x, y]) => terrain(x, y)).filter(Number.isFinite));
    const fit = fitRoof(polys, sample(polys, (x, y) => surface(x, y) - base));
    if (fit && fit.h > 2) {
      const top = highest(fit);
      if (said && Math.abs(top - said) > 6) mismatches.push(`${t.name ?? k.id}: lidar ${top.toFixed(0)} m, map says about ${said.toFixed(0)} m`);
      ({ h, roof } = fit);
      src = "lidar";
    }
  }
  const low = minus(polys, yardCut);
  return {
    id: k.id, name: t.name, polys: tidy(polys),
    low: Math.abs(area(low) - area(polys)) > 1 ? tidy(low) : undefined,
    h: r2(h), src,
    levels, material: t["building:material"], use: t.building ?? "part", seed: r2(seed), roof: tidyRoof(roof),
  } satisfies Building;
}).filter((b) => b.polys.length);

function highest({ h, roof }: { h: number; roof: Roof }) {
  if (roof.kind === "pitched") return roof.ridge;
  if (roof.kind === "stepped") return roof.layers.at(-1)!.h;
  if (roof.kind === "folded") return roof.tris.reduce((m, v, i) => (i % 3 === 2 && v > m ? v : m), h);
  return h;
}

function tidyRoof(r: Roof): Roof {
  if (r.kind === "stepped") return { ...r, layers: r.layers.map((l) => ({ h: r2(l.h), polys: tidy(l.polys) })) };
  if (r.kind === "pitched") return { ...r, at: [r2(r.at[0]), r2(r.at[1])], a: Math.round(r.a * 1e4) / 1e4, half: r2(r.half), ridge: r2(r.ridge) };
  return r;
}

// Ground on a coarse grid. Without lidar the board is flat.
const STEP = 4;
let ground: City["ground"];
if (nudge) {
  const nx = Math.ceil((board[2] - board[0]) / STEP) + 1, my = Math.ceil((board[3] - board[1]) / STEP) + 1;
  const z: number[] = [];
  for (let j = 0; j < my; j++) for (let i = 0; i < nx; i++) z.push(r2(terrain(board[0] + i * STEP, board[1] + j * STEP)));
  const low = Math.min(...z.filter(Number.isFinite));
  ground = { step: STEP, nx, ny: my, z: z.map((v) => (Number.isFinite(v) ? r2(v - low) : 0)) };
}

const sites = els.flatMap((el) => (el.type === "way" && el.tags?.landuse === "construction" ? meet(shape(el), boardPoly) : []));

const isPath = (k: string) => /footway|path|steps|cycleway/.test(k);
const kerbs = tidy(meet(strokes(streets.filter((x) => !x.roofed && !isPath(x.kind))), boardPoly)).flat();

const trees: Pt[] = [], shops: City["shops"] = [];
for (const el of els) {
  if (!el.tags || el.type !== "node") continue;
  const p = nodes.get(el.id)!;
  if (!onBoard(p)) continue;
  const q: Pt = [r2(p[0]), r2(p[1])];
  if (el.tags.natural === "tree") trees.push(q);
  if ((el.tags.shop || el.tags.amenity) && el.tags.name && Number(el.tags.level ?? 0) === 0) shops.push({ name: el.tags.name, at: q });
}

const city: City = {
  board, ground, kerbs, buildings, trees, shops, sites: tidy(sites),
  streets: streets.map((x) => ({ ...x, line: x.line.map(([a, b]) => [r2(a), r2(b)]) })),
  arcades: arcades.map((x) => ({ ...x, line: x.line.map(([a, b]) => [r2(a), r2(b)]) })),
};
mkdirSync("public", { recursive: true });
writeFileSync("public/city.json", JSON.stringify(city));
const count = (s: string) => buildings.filter((b) => b.src === s).length;
console.log(`board ${board[2] - board[0]} x ${board[3] - board[1]} m, centre ${ex},${ny}`);
console.log(`${buildings.length} buildings (${dropped} nested units dropped): ${count("lidar")} from lidar, ${count("tag")} tagged, ${count("levels")} from floors, ${count("guess")} guessed`);
console.log(`${streets.length} streets, ${arcades.length} arcade pieces, ${yards.length} yards, ${trees.length} trees, ${shops.length} shops`);
const kinds = Object.entries(Object.groupBy(buildings, (b) => b.roof.kind)).map(([k, v]) => `${v!.length} ${k}`);
console.log(`roofs: ${kinds.join(", ")}`);
for (const m of mismatches) console.log("check " + m);

// OSM and lidar in; public/city.json (the middle tile) and public/tiles/*.json (the others) out.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BBOX } from "./area.ts";
import { area, inPoly, meet, minus, rect, ringArea, strokes, trim, union, widen, type Poly, type Pt, type Ring } from "./geom.ts";
import { fitRoof, sample } from "./heights.ts";
import { align, raster } from "./lidar.ts";
import { CHANGED, FRONT_HEIGHTS, HALLS, HEIGHTS } from "./overrides.ts";
import { toGrid } from "./project.ts";
import { ARCADES, STREET_WIDTH, YARD_WIDTH } from "./streets.ts";
import { ATRIUM, TO_BRIGGATE } from "../src/landmarks/atrium.ts";
import { strip } from "../src/landmarks/railway.ts";
import { distance } from "../src/city/line.ts";
import type { Bridge, Building, Cap, City, Roof, Street, Trim, Windows } from "../src/city/types.ts";

type Tags = Record<string, string>;
type El =
  | { type: "node"; id: number; lon: number; lat: number; tags?: Tags }
  | { type: "way"; id: number; nodes: number[]; tags?: Tags }
  | { type: "relation"; id: number; members: { type: string; ref: number; role: string }[]; tags?: Tags };

// One download for each tile. They share the elements along their edges. The middle one goes first.
const parts = [4, 0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11].map((i): El[] => JSON.parse(readFileSync(`data/raw/wide/osm-${i}.json`, "utf8")).elements);
const els: El[] = [...new Map(parts.flat().reverse().map((e) => [e.type + e.id, e])).values()].reverse();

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
const middle: City["board"] = [Math.ceil(w - ex) + 6, Math.ceil(s - ny) + 6, Math.floor(e - ex) - 6, Math.floor(n - ny) - 6];
const [across, up] = [middle[2] - middle[0], middle[3] - middle[1]];
const board: City["board"] = [middle[0] - across, middle[1] - 2 * up, middle[2] + across, middle[3] + up];
const TILES = ["ssw", "ss", "sse", "sw", "s", "se", "w", "c", "e", "nw", "n", "ne"].map((id, i) => { const dx = ((i % 3) - 1) * across, dy = (Math.floor(i / 3) - 2) * up; return { id, board: [middle[0] + dx, middle[1] + dy, middle[2] + dx, middle[3] + dy] as City["board"] }; });
const within = ([x, y]: Pt, [x0, y0, x1, y1]: City["board"]) => x >= x0 && x < x1 && y >= y0 && y < y1;
const central = (ps: Poly[]) => within(centre(ps), middle);
/** The middle of the largest piece, by area. */
function centre(ps: Poly[]): Pt {
  const r = ps.map((p) => p[0]).reduce((a, b) => (Math.abs(ringArea(b)) > Math.abs(ringArea(a)) ? b : a));
  let x = 0, y = 0, t = 0;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], c = p[0] * q[1] - q[0] * p[1]; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; t += 3 * c; });
  return [x / t, y / t];
}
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

/** "Under Arches" is the viaduct, mapped as a building. */
const VIADUCT = 438512415, railway = strip();

type Raw = { id: number; tags: Tags; polys: Poly[]; area: number; part: boolean };
const raw: Raw[] = [];
for (const el of els) {
  const t = el.tags;
  if (!t || el.type === "node") continue;
  const part = !!t["building:part"] && t["building:part"] !== "no";
  if (!part && (!t.building || t.building === "no" || t.building === "roof")) continue;
  if (t["building:part"] === "roof") continue;
  if (Number(t.layer ?? 0) < 0) continue; // shops mapped inside Trinity's lower floors
  if (el.id === VIADUCT) continue;
  const polys = minus(meet(shape(el), boardPoly), [railway]);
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

let files: Map<string, Poly[]> | undefined;
const streets: Street[] = [];
const arcades: City["arcades"] = [];
const yards: { line: Pt[]; w: number }[] = [];
const indoors = kept.filter((k) => central(k.polys) && /Trinity Leeds$|Market|Hall$/.test(k.tags.name ?? "") || k.tags.shop === "mall");
for (const el of els) {
  const t = el.tags;
  if (el.type !== "way" || !t?.highway || t.area === "yes") continue;
  const width = STREET_WIDTH[t.highway];
  if (!width) continue;
  if (t.tunnel === "yes" && /^(motorway|trunk|primary)/.test(t.highway)) continue; // the ring road, far below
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
  else if (name && !indoors.some((k) => k.polys.some((p) => inPoly(mid, p)))) {
    // A named way that runs through a building goes under it, whether or not the map says so.
    for (const under of through(line)) { yards.push({ line: under, w: YARD_WIDTH }); console.log(`yard: ${name}, ${length(under).toFixed(0)} m under a building`); }
  }
  streets.push({ name, kind: t.highway, line, w: ARCADES[name] && roofed ? ARCADES[name].w : width, roofed: !!roofed });
}

/** Whether a point is inside a building. The outlines are filed by place, or this would take most of the bake. */
function built(p: Pt) { return !!filed().get(`${Math.floor(p[0] / 50)},${Math.floor(p[1] / 50)}`)?.some((q) => inPoly(p, q)); }
function filed() {
  if (files) return files;
  files = new Map();
  for (const k of kept) for (const q of k.polys) { const [x0, y0, x1, y1] = bounds([q]); for (let x = Math.floor(x0 / 50); x <= x1 / 50; x++) for (let y = Math.floor(y0 / 50); y <= y1 / 50; y++) { const id = `${x},${y}`, l = files.get(id); if (l) l.push(q); else files.set(id, [q]); } }
  return files;
}

/** The stretches of a line that are inside a building, if they are of a likely length. */
function through(line: Pt[]) {
  const pts = line.slice(1).flatMap((b, i) => { const a = line[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); return Array.from({ length: n }, (_, k): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  const is = pts.map(built);
  const out: Pt[][] = [];
  for (let i = 0, j = 0; i < pts.length; i = Math.max(j, i + 1)) { j = i; while (is[j]) j++; if (j - i > 3 && j - i < 80) out.push(pts.slice(i, j)); }
  // Only the ends and the real bends: a string of points on one line upsets the clipping.
  return out.map((l) => l.filter((p, i) => { const a = l[i - 1], b = l[i + 1]; return !a || !b || Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 0.01; }));
}
function length(l: Pt[]) { return l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0); }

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

const [dsm, dtm] = await Promise.all(["dsm", "dtm"].map(async (name) => { const [a, b] = await Promise.all(["", "-south"].map((part) => raster(`data/raw/wide/${name}${part}.tif`))); return a && b && ((e: number, n: number) => { const v = a(e, n); return Number.isFinite(v) ? v : b(e, n); }); }));
const nudge = dsm && dtm ? align(kept.filter((k) => k.area > 150 && central(k.polys)).flatMap((k) => k.polys), (x, y) => dsm(x + ex, y + ny)) : undefined;
if (nudge) console.log(`lidar nudge ${nudge.dx.toFixed(2)}, ${nudge.dy.toFixed(2)} m, mean drop at walls ${nudge.score.toFixed(1)} m`);
const surface = (x: number, y: number) => dsm!(x + ex + nudge!.dx, y + ny + nudge!.dy);
const terrain = (x: number, y: number) => dtm!(x + ex + nudge!.dx, y + ny + nudge!.dy);

/** What sources say about the fronts, by OSM id. See bake/fronts.json, which names each source. */
type Front = { street: string; levels?: number; mixed?: boolean; shops?: boolean; tint?: string; material?: string; windows?: Windows; bays?: number; trims?: Said[] };
type Said = { turret?: [string, string]; ends?: Cap; cap?: Cap; r?: number; gables?: number; shape?: "point" | "curve" | "pediment"; street?: string; timeball?: boolean };
const fronts: Record<string, Front> = JSON.parse(readFileSync("bake/fronts.json", "utf8"));
const toStreet = (p: Pt, name: string) => Math.min(...streets.filter((s) => s.name === name).map((s) => distance(p, s.line)));

function crown(polys: Poly[], front: Front): Trim[] {
  return (front.trims ?? []).map((t): Trim => {
    if (t.timeball) return { kind: "timeball" };
    if (t.gables) return { kind: "gables", n: t.gables, shape: t.shape!, street: t.street ?? front.street };
    if (t.ends) return { kind: "ends", cap: t.ends, r: t.r! };
    // The corner of two streets is the corner of the building closest to both.
    const at = polys.flatMap((p) => p[0]).reduce((a, b) => { const d = (q: Pt) => toStreet(q, t.turret![0]) + toStreet(q, t.turret![1]); return d(b) < d(a) ? b : a; });
    return { kind: "turret", at: [r2(at[0]), r2(at[1])], cap: t.cap!, r: t.r ?? 1.4 };
  });
}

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
  const halls = HALLS.filter((x) => x.of.includes(k.id) && !x.under).map((x) => [x.ring]), cut = minus(k.polys, [...arcadeCut, ...(t.name === "Trinity Leeds" ? [[ATRIUM]] : []), ...halls]);
  const polys = halls.length ? cut.filter((p) => area([p]) > 4) : cut;
  const fixed = FRONT_HEIGHTS[k.id], front = fronts[k.id];
  if (fixed) {
    h = fixed.h; src = "guess";
    if (fixed.back) roof = { kind: "stepped", layers: [{ h: fixed.back.h, polys: minus(polys, polys.flatMap((p) => widen([...p[0], p[0][0]], fixed.back!.in * 2))) }] };
  } else if (nudge && t.building !== "hut") {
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
  const low = minus(polys, [...yardCut, ...HALLS.filter((x) => x.of.includes(k.id) && x.under).map((x) => [x.ring])]);
  return {
    id: k.id, name: t.name, polys: tidy(polys),
    low: Math.abs(area(low) - area(polys)) > 1 ? tidy(low) : undefined,
    h: r2(h), src,
    levels: front?.levels !== undefined ? front.levels || undefined : levels, material: front?.material ?? t["building:material"], use: t.building ?? "part", seed: r2(seed), roof: tidyRoof(roof),
    ...(front && { main: front.street, mixed: front.mixed, shopless: front.shops === false || undefined, tint: front.tint, windows: front.windows, bays: front.bays, trims: front.trims && crown(polys, front) }),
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
let ground: City["ground"], low = Infinity;
if (nudge) {
  const nx = Math.ceil((board[2] - board[0]) / STEP) + 1, y0 = middle[1] - Math.ceil((2 * up) / STEP) * STEP, my = Math.ceil((board[3] - y0) / STEP) + 1;
  const z: number[] = [];
  for (let j = 0; j < my; j++) for (let i = 0; i < nx; i++) z.push(r2(terrain(board[0] + i * STEP, y0 + j * STEP)));
  // Zero is the lowest point of the middle tile. The river is below that.
  for (let y = middle[1]; y < middle[3] + STEP; y += STEP) for (let x = middle[0]; x <= middle[2]; x += STEP) low = Math.min(low, r2(terrain(x, y)));
  ground = { x0: board[0], y0, step: STEP, nx, ny: my, z: z.map((v) => (Number.isFinite(v) ? r2(v - low) : 0)) };
}

const sites = els.flatMap((el) => (el.type === "way" && el.tags?.landuse === "construction" ? meet(shape(el), boardPoly) : []));

const isPath = (k: string) => /footway|path|steps|cycleway/.test(k);

const trees: Pt[] = [], shops: City["shops"] = [];
const halls = indoors.filter((k) => /Hall$/.test(k.tags.name ?? ""));
/** Amenities with a front of their own. Not cash machines, car parks or post boxes. */
const FRONTS = /^(bank|bar|bureau_de_change|cafe|clinic|dentist|doctors|fast_food|ice_cream|money_transfer|nightclub|pharmacy|post_office|pub|restaurant|social_facility|theatre)$/;
for (const el of els) {
  const t = el.tags;
  if (!t) continue;
  const area = el.type === "node" ? undefined : shape(el).sort((a, b) => ringArea(b[0]) - ringArea(a[0]))[0]?.[0];
  if (el.type !== "node" && !area) continue;
  const p: Pt = area ? [area.reduce((s, q) => s + q[0], 0) / area.length, area.reduce((s, q) => s + q[1], 0) / area.length] : nodes.get(el.id)!;
  if (!onBoard(p)) continue;
  const q: Pt = [r2(p[0]), r2(p[1])];
  if (t.natural === "tree" && !area) trees.push(q);
  const kind = t.shop && t.shop !== "mall" ? t.shop : FRONTS.test(t.amenity ?? "") ? t.amenity : undefined;
  if (!kind || !t.name || !(t.level ?? "0").split(/[;,]/).some((l) => l === "g" || Number(l) === 0)) continue;
  // The font has no Chinese letters.
  const name = t.name.replace(/\s*\(?[\u3000-\u9fff]+\)?/g, "").replace(/\s+/g, " ").trim(), news = CHANGED.find((c) => c.name === name && (!c.street || c.street === t["addr:street"]));
  if (news && !news.now) continue;
  shops.push({ name: news?.now ?? name, at: news?.at ?? q, kind, street: t["addr:street"] ?? news?.on, area: area && tidy([[area]])[0]?.[0], stall: halls.some((k) => k.polys.some((x) => inPoly(p, x))) || undefined });
}

// The arcades have numbered shops. A pin with a number says where that number is, so a newer list can be laid over the map.
const { about: _, ...listed }: Record<string, Record<string, string>> = JSON.parse(readFileSync("bake/arcades.json", "utf8")) as never;
const number = (s: string) => { const n = s.match(/\d+/g)!.map(Number); return (n[0] + n.at(-1)!) / 2 + (/\da/.test(s) ? 0.5 : 0); };
for (const [street, units] of Object.entries(listed)) {
  const at = new Map(Object.entries(units).map(([no, name]) => [name, number(no)]));
  const pins = els.flatMap((el) => {
    const t = el.tags, no = t?.["addr:street"] === street && t["addr:housenumber"];
    if (el.type !== "node" || !no || !/\d/.test(no)) return [];
    const n = number(no), moved = at.get(t!.name) !== undefined && Math.abs(at.get(t!.name)! - n) > 1; // a pin at an old address
    return moved ? [] : [{ n, side: Math.trunc(n) === n && !/-/.test(no) ? n % 2 : Number(no.match(/\d+/)![0]) % 2, p: nodes.get(el.id)! }];
  });
  // New shops with no street on the map are on this list too.
  for (let i = shops.length - 1; i >= 0; i--) if (shops[i].street === street || (!shops[i].street && at.has(shops[i].name))) shops.splice(i, 1);
  for (const [no, name] of Object.entries(units)) {
    const n = number(no), row = pins.filter((q) => q.side === Number(no.match(/\d+/)![0]) % 2).sort((a, b) => a.n - b.n).filter((q, i, l) => !i || q.n > l[i - 1].n);
    if (!row.length) throw new Error(`${street} has no numbered pin on the side of ${no}`);
    const k = Math.min(Math.max(1, row.findIndex((q) => q.n >= n)), row.length - 1), a = row[k - 1] ?? row[0], b = n > row.at(-1)!.n ? row.at(-1)! : row[k] ?? row[0], from = n > row.at(-1)!.n ? row.at(-2) ?? b : a, t = b.n === from.n ? 0 : (n - from.n) / (b.n - from.n);
    shops.push({ name, at: [r2(from.p[0] + (b.p[0] - from.p[0]) * t), r2(from.p[1] + (b.p[1] - from.p[1]) * t)], kind: "shop", street });
  }
}

// --- Water, parks and bridges ------------------------------------------------

const water = els.flatMap((el) => (el.type !== "node" && el.tags?.natural === "water" && !el.tags.tunnel && !el.tags.covered ? meet(shape(el), boardPoly) : []));
const GREEN = /^(park|garden|pitch|grass|cemetery|flowerbed|village_green|recreation_ground|religious)$/;
const greens = minus(union(els.flatMap((el) => (el.type !== "node" && el.tags && !el.tags.building && (GREEN.test(el.tags.leisure ?? "") || GREEN.test(el.tags.landuse ?? "")) ? meet(shape(el), boardPoly) : []))), water);

/** The last return of the lidar, which sees a bridge where the ground model sees what is under it. */
const deck = (x: number, y: number) => { const v: number[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) v.push(surface(x + i, y + j)); return v.sort((a, b) => a - b)[4]; };
const spans = els.filter((el): el is Extract<El, { type: "way" }> => el.type === "way" && !!el.tags?.highway && !!el.tags.bridge && el.tags.bridge !== "no" && !el.tags.covered && !el.tags.tunnel && !!STREET_WIDTH[el.tags.highway]);
const landings = new Map<number, number>();
for (const s of spans) for (const id of [s.nodes[0], s.nodes.at(-1)!]) landings.set(id, (landings.get(id) ?? 0) + 1);
const bridges: Bridge[] = spans.flatMap((s): Bridge[] => {
  const line = lineOf(s.nodes);
  if (line.length < 2 || !line.every(onBoard)) return [];
  // A point every few metres. Where the way ends on the ground, take the ground.
  const pts = line.flatMap((b, i): Pt[] => { if (!i) return [b]; const a = line[i - 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]); });
  let z = pts.map((p) => deck(...p));
  for (const [i, id] of [[0, s.nodes[0]], [pts.length - 1, s.nodes.at(-1)!]] as const) if (landings.get(id) === 1) z[i] = terrain(...pts[i]);
  // Lamps, trees and buses stand on bridges, so take out single jumps.
  for (let pass = 0; pass < 3; pass++) z = z.map((v, i) => (i && i < z.length - 1 ? [z[i - 1], v, z[i + 1]].sort((a, b) => a - b)[1] : v));
  if (Math.max(...z.map((v, i) => v - terrain(...pts[i]))) < 1) return []; // on the ground after all
  return [{ name: s.tags!.name ?? "", kind: s.tags!.highway, w: STREET_WIDTH[s.tags!.highway], line: pts.map((p, i) => [r2(p[0]), r2(p[1]), r2(z[i] - low)]) }];
});

// --- Tiles -------------------------------------------------------------------

const short = (l: Pt[]) => l.map(([a, b]): Pt => [r2(a), r2(b)]);
/** Whether a line comes within d of a tile. */
const touches = (l: Pt[], [x0, y0, x1, y1]: City["board"], d: number) => l.some((b, i) => { const a = l[i - 1] ?? b; return Math.max(a[0], b[0]) > x0 - d && Math.min(a[0], b[0]) < x1 + d && Math.max(a[1], b[1]) > y0 - d && Math.min(a[1], b[1]) < y1 + d; });
/** Buildings that go with a model in another tile than their own. */
const PINNED: Record<string, string> = { "Trinity Leeds": "c" };
mkdirSync("public/tiles", { recursive: true });
for (const { id, board: b } of TILES) {
  const own = buildings.filter((x) => (PINNED[x.name ?? ""] ?? TILES.find((t) => within(centre(x.polys), t.board))?.id) === id), cell = [rect(...b)], near = streets.filter((s) => touches(s.line, b, 25));
  // A shop goes with the building that it is in.
  const home = (p: Pt) => buildings.find((x) => x.polys.some((q) => inPoly(p, q)));
  const tile: City = {
    id, board: b, ground: id === "c" ? ground : undefined,
    kerbs: tidy(meet(strokes(near.filter((x) => !x.roofed && !isPath(x.kind))), cell)).flat(),
    buildings: own, trees: trees.filter((p) => within(p, b)),
    shops: shops.filter((s) => { const h = home(s.at); return h ? own.includes(h) : within(s.at, b); }),
    sites: tidy(meet(sites, cell)), water: tidy(meet(water, cell)), greens: tidy(meet(greens, cell)),
    bridges: bridges.filter((x) => { const m = x.line[x.line.length >> 1]; return within([m[0], m[1]], b); }),
    streets: near.map((x) => ({ ...x, line: short(x.line) })),
    arcades: arcades.filter((a) => within(a.line[a.line.length >> 1], b)).map((x) => ({ ...x, line: short(x.line) })),
  };
  const text = JSON.stringify(tile);
  writeFileSync(id === "c" ? "public/city.json" : `public/tiles/${id}.json`, text);
  console.log(`${id}: ${own.length} buildings, ${tile.shops.length} shops, ${tile.bridges.length} bridges, ${(text.length / 1000).toFixed(0)} kB`);
}
const count = (s: string) => buildings.filter((b) => b.src === s).length;
console.log(`board ${board[2] - board[0]} x ${board[3] - board[1]} m, centre ${ex},${ny}`);
console.log(`${buildings.length} buildings (${dropped} nested units dropped): ${count("lidar")} from lidar, ${count("tag")} tagged, ${count("levels")} from floors, ${count("guess")} guessed`);
console.log(`${streets.length} streets, ${arcades.length} arcade pieces, ${yards.length} yards, ${trees.length} trees, ${shops.length} shops`);
const kinds = Object.entries(Object.groupBy(buildings, (b) => b.roof.kind)).map(([k, v]) => `${v!.length} ${k}`);
console.log(`roofs: ${kinds.join(", ")}`);
for (const m of mismatches) console.log("check " + m);

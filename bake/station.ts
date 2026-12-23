// Leeds station from the map: src/landmarks/stationplan.ts, with the platforms, the tracks and the ground that the station covers.
// Run it by hand after a change here or in under.ts: node bake/station.ts
import { readFileSync, writeFileSync } from "node:fs";
import { area, gather, meet, minus, rect, ringArea, strokes, union, type Poly, type Pt } from "./geom.ts";
import { toGrid } from "./project.ts";
import { DARK, LITTLE, NEVILLE, outlineOf, RIVER, streetOf, SWINEGATE, WHARF } from "../src/landmarks/under.ts";
import { at as rail, FROM, JOIN, north, south, TRACKS } from "../src/landmarks/railway.ts";

type El = { type: string; id: number; lon: number; lat: number; nodes: number[]; tags?: Record<string, string> };
const els: El[] = [...new Map([4, 0, 1, 2, 3, 5, 6, 7, 8].flatMap((i) => JSON.parse(readFileSync(`data/raw/wide/osm-${i}.json`, "utf8")).elements as El[]).reverse().map((e) => [e.type + e.id, e])).values()];
const nodes = new Map(els.filter((e) => e.type === "node").map((e) => { const [x, y] = toGrid(e.lon, e.lat); return [e.id, [x - 430315, y - 433552] as Pt]; }));
const line = (e: El) => e.nodes.map((n) => nodes.get(n)).filter((p): p is Pt => !!p);
const ways = els.filter((e) => e.type === "way" && e.tags);
/** The west edge of the board, the middle of the station, and where the viaduct starts. */
const WEST = -816, inside = ([x, y]: Pt) => x > -880 && x < -120 && y < -262 && y > -490;

/** Where the height of the tracks bends. Shapes are cut there, so that every piece is flat. */
export const BENDS = [-690, -560, -430, -330, -283, -240, -211.4, -138.6];
const bands = [WEST, ...BENDS, -200].flatMap((x, i, l) => (i ? [rect(l[i - 1], -600, x, -200)] : []));
const r2 = (v: number) => Math.round(v * 100) / 100;
const tidy = (ps: Poly[]) => ps.filter((p) => area([p]) > 0.3).map((p) => p.map((r, i) => { const q = r.map(([x, y]): Pt => [r2(x), r2(y)]).filter(([x, y], k, a) => { const b = a[(k + 1) % a.length]; return Math.hypot(x - b[0], y - b[1]) > 0.05; }); return ringArea(q) > 0 === (i === 0) ? q : q.reverse(); }));
const sliced = (ps: Poly[]) => tidy(bands.flatMap((b) => meet(ps, [b])));

// --- Tracks: from the edge of the board to where the viaduct has three.
const [n0, s0] = [rail(FROM, north(FROM)), rail(FROM, south(FROM))], EAST = rail(JOIN)[0];
/** The viaduct has a parapet on its south side, which leaves the last track a little less room than the map gives it. */
const clear = (p: Pt): Pt => {
  if (p[0] < -225) return p;
  let best = { s: 0, d: 0, off: Infinity };
  for (let s = FROM; s < -90; s += 0.5) { const [a, b] = [rail(s), rail(s, 1)], d = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]), off = Math.hypot(p[0] - a[0] - d * (b[0] - a[0]), p[1] - a[1] - d * (b[1] - a[1])); if (off < best.off) best = { s, d, off }; }
  const most = south(best.s) - 2.2;
  if (best.d <= most) return p;
  const [a, b] = [rail(best.s, best.d), rail(best.s, most)];
  return [p[0] + b[0] - a[0], p[1] + b[1] - a[1]];
};
const tracks: Pt[][] = [];
for (const w of ways) {
  if (w.tags!.railway !== "rail" || !line(w).some(inside)) continue;
  let run: Pt[] = [];
  const done = () => { if (run.length > 1) tracks.push(run); run = []; }, l = line(w);
  l.forEach((b, i) => {
    const ok = (p: Pt) => p[0] > WEST - 0.01 && p[0] < EAST + 0.01;
    if (!i) { if (ok(b)) run.push(clear(b)); return; }
    const a = l[i - 1], stops = [WEST, EAST, ...BENDS].map((x) => (x - a[0]) / (b[0] - a[0])).filter((t) => t > 0.001 && t < 0.999).sort((p, q) => p - q);
    for (const t of [...stops, 1]) { const p: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (ok(p)) run.push(clear(p)); else done(); }
  });
  done();
}

// The last points go on to the tracks of the viaduct.
for (const t of tracks) for (const i of [0, t.length - 1]) if (Math.abs(t[i][0] - EAST) < 0.02) t[i] = TRACKS.map((k) => rail(JOIN, k.d)).reduce((a, b) => (Math.hypot(b[0] - t[i][0], b[1] - t[i][1]) < Math.hypot(a[0] - t[i][0], a[1] - t[i][1]) ? b : a));

// --- Platforms: the map has one shape for each part, so join them. The way 947774225 is the floor at the heads of the tracks.
const islands = gather(ways.filter((w) => (w.tags!.railway === "platform" || w.id === 947774225) && w.nodes[0] === w.nodes.at(-1) && line(w).some(inside)).map((w): Poly => [line(w).slice(0, -1)]), 0.05).map((p): Poly => [p[0], ...p.slice(1).filter((h) => Math.abs(ringArea(h)) > 3)]);

const [ra, rb] = RIVER.south;

// --- The deck: what stands on arches, and a strip along the tracks to the west.
const hull: Pt[] = [s0, [-223.9, -319.4], [-245.6, -328], [-262.5, -334.6], [-280.3, -342.5], [-306.8, -353.8], [-337.3, -364.5], [-348.6, -367.8], [-363, -371.9], [-377, -376.2], rb, ra, [-516.6, -414.5], [-534.7, -419.6], [-547, -423], [-561.8, -425.7], [-586.9, -429.8], [-600, -431.4], [-600, -340],
  [-525.2, -306], [-516, -303.4], [-466.2, -274.8], [-456.3, -268], [-443.7, -285.1], [-439.2, -281.6], [-436.1, -295], [-433.1, -298.7], [-424.2, -309.9], [-421.8, -314.6], [-396.5, -309.6], [-361.3, -302.5], [-337.6, -297.8], [-330.9, -293], [-330.8, -283.1], [-326, -282.9], [-326, -278.6], [-255, -277.6], n0];
const annexe = ways.find((w) => w.id === 895751708)!;
const deck = tidy(minus(gather([[hull], ...strokes(tracks.filter((l) => l[0][0] < -590 || l.at(-1)![0] < -590).map((l) => ({ line: l, w: 5.4 }))), ...islands], 0.05).map((p): Poly => [p[0]]), [[line(annexe).slice(0, -1)], rect(-900, -600, WEST, -200)]).filter((p) => area([p]) > 100)).map((p): Poly => [p[0]]);
const beyond = meet(deck, [[[n0, s0, [s0[0] + 30, s0[1]], [n0[0] + 30, n0[1]]]]]), ground = minus(deck, beyond);

// --- What goes under it.
const far = (p: Pt, d: number): Pt => [p[0] - RIVER.along[0] * d, p[1] - RIVER.along[1] * d];
const river: Poly = [[far(ra, -8), far(rb, -8), far(rb, 104), far(ra, 104)]];
const streets = [NEVILLE, SWINEGATE].map(streetOf);
const sunk = union([outlineOf(DARK), outlineOf(LITTLE), outlineOf(WHARF), river]), step: Poly = [[[-359.6, -349.4], [-361.6, -349.6], [-361.6, -358.2], [-360, -358.2]]], ways2 = union([...sunk, ...streets, step]); // `step` closes the gap between Neville Street and the arch that opens from it
const pits = tidy(meet(sunk, ground));

const out = {
  DECK: tidy(ground), DECK_SOLID: sliced(minus(ground, ways2)), DECK_OVER: sliced(meet(ground, ways2)),
  PLATFORMS: tidy(islands), PLATFORMS_SOLID: sliced(minus(islands, ways2)), PLATFORMS_OVER: sliced(meet(islands, ways2)),
  TRACKS: tracks.map((l) => l.map(([x, y]): Pt => [r2(x), r2(y)])), PITS: pits,
};
writeFileSync("src/landmarks/stationplan.ts", `// Made by bake/station.ts from the map. Do not edit.\nimport type { Poly, Pt } from "../city/types.ts";\n\n/** Where the height of the tracks bends. */\nexport const BENDS = ${JSON.stringify(BENDS)};\n${Object.entries(out).map(([k, v]) => `export const ${k}: ${k === "TRACKS" ? "Pt[][]" : "Poly[]"} = ${JSON.stringify(v)};`).join("\n")}\n`);
for (const [k, v] of Object.entries(out)) console.log(k, v.length, k === "TRACKS" ? "" : area(v as Poly[]).toFixed(0));

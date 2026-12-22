import assert from "node:assert/strict";
import { test } from "node:test";
import { area, box, minus, rect, trim, widen, type Poly, type Pt } from "../bake/geom.ts";
import { fitRoof, sample } from "../bake/heights.ts";
import { align } from "../bake/lidar.ts";
import { toGrid } from "../bake/project.ts";

const turn = (p: Poly, a: number): Poly => p.map((r) => r.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] as Pt));
const noise = (x: number, y: number) => Math.sin(x * 12.9 + y * 78.2) * 0.12;

test("projection is within a few metres of the published Caister point", () => {
  const [e, n] = toGrid(1.716073973, 52.658007833);
  assert.ok(Math.hypot(e - 651409.804, n - 313177.45) < 5, `${e}, ${n}`);
});

test("flat roof", () => {
  const p = [rect(0, 0, 20, 12)];
  const f = fitRoof(p, sample(p, (x, y) => 14 + noise(x, y)))!;
  assert.equal(f.roof.kind, "flat");
  assert.ok(Math.abs(f.h - 14) < 0.2);
});

test("pitched roof on a turned building keeps its ridge and eaves", () => {
  const a = 0.4, p = [turn(rect(0, 0, 24, 10), a)];
  const read = (x: number, y: number) => 13 - 0.8 * Math.abs(-x * Math.sin(a) + y * Math.cos(a) - 5) + noise(x, y);
  const f = fitRoof(p, sample(p, read))!;
  assert.equal(f.roof.kind, "pitched");
  if (f.roof.kind !== "pitched") return;
  assert.ok(Math.abs(f.roof.ridge - 13) < 0.4, `ridge ${f.roof.ridge}`);
  assert.ok(Math.abs(f.h - 9) < 0.5, `eaves ${f.h}`);
  assert.ok(Math.abs(Math.sin(f.roof.a - a)) < 0.02);
});

test("stepped roof becomes a layer of the right size", () => {
  const p = [rect(0, 0, 40, 30)];
  const f = fitRoof(p, sample(p, (x, y) => (x > 24 ? 22 : 12) + noise(x, y)))!;
  assert.equal(f.roof.kind, "stepped");
  if (f.roof.kind !== "stepped") return;
  assert.equal(f.roof.layers.length, 1);
  assert.ok(Math.abs(area(f.roof.layers[0].polys) - 480) < 100, `${area(f.roof.layers[0].polys)}`);
});

test("a roof vent does not make a layer", () => {
  const p = [rect(0, 0, 40, 30)];
  const f = fitRoof(p, sample(p, (x, y) => (Math.hypot(x - 10, y - 10) < 2 ? 18 : 12) + noise(x, y)))!;
  assert.equal(f.roof.kind, "flat");
});

test("a double gable is folded, and its walls close", () => {
  const p = [rect(0, 0, 30, 24)];
  const read = (x: number, y: number) => 12 - 0.8 * Math.abs((y % 12) - 6) + noise(x, y);
  const f = fitRoof(p, sample(p, read))!;
  assert.equal(f.roof.kind, "folded");
  if (f.roof.kind !== "folded") return;
  let round = 0, covered = 0;
  const { rim, tris } = f.roof;
  for (let i = 0; i < rim.length; i += 6) round += Math.hypot(rim[i + 3] - rim[i], rim[i + 4] - rim[i + 1]);
  for (let i = 0; i < tris.length; i += 9) covered += Math.abs((tris[i + 3] - tris[i]) * (tris[i + 7] - tris[i + 1]) - (tris[i + 4] - tris[i + 1]) * (tris[i + 6] - tris[i])) / 2;
  assert.ok(Math.abs(round - 108) < 0.5, `walls ${round}`);
  assert.ok(Math.abs(covered - 720) < 1, `roof ${covered}`);
  assert.ok(tris.length / 9 < 80, `${tris.length / 9} facets`);
});

test("an outline drawn 2 m too wide does not make the roof sag", () => {
  const p = [rect(0, 0, 40, 30)];
  const f = fitRoof(p, sample(p, (x, y) => (x > 38 ? 4 + (40 - x) : 15) + noise(x, y)))!;
  assert.equal(f.roof.kind, "flat");
  assert.ok(Math.abs(f.h - 15) < 0.3, `${f.h}`);
});

test("glass over part of a building does not pull its roof to the floor", () => {
  const p = [rect(0, 0, 40, 30)];
  const f = fitRoof(p, sample(p, (x, y) => (x > 34 ? 0.1 : 15) + noise(x, y)))!;
  assert.ok(Math.abs(f.h - 15) < 0.5, `${f.h}`);
});

test("align finds a known shift", () => {
  const ps = [rect(0, 0, 30, 20), rect(50, 10, 70, 45)];
  const read = (x: number, y: number) => (ps.some(([r]) => x - 2 > r[0][0] && x - 2 < r[2][0] && y + 1.5 > r[0][1] && y + 1.5 < r[2][1]) ? 15 : 0);
  const { dx, dy } = align(ps, read);
  assert.ok(Math.abs(dx - 2) <= 0.75 && Math.abs(dy + 1.5) <= 0.75, `${dx}, ${dy}`);
});

test("trim keeps the longest run and its bends", () => {
  assert.deepEqual(trim([[0, 0], [10, 0], [10, 10], [10, 14]], ([, y]) => y <= 12), [[0, 0], [10, 0], [10, 10], [10, 12]]);
  assert.deepEqual(trim([[0, 0], [20, 0]], ([x]) => x >= 5 && x <= 15), [[5, 0], [15, 0]]);
});

test("cutting a passage and boxing a ring", () => {
  assert.ok(Math.abs(area(minus([rect(0, 0, 20, 10)], widen([[10, -5], [10, 15]], 4))) - 160) < 0.01);
  const b = box(turn(rect(0, 0, 30, 8), 0.3)[0]);
  assert.ok(Math.abs(b.u1 - b.u0 - 30) < 0.01 && Math.abs(b.v1 - b.v0 - 8) < 0.01);
});

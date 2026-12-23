import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { plan } from "../src/landmarks/classical.ts";
import { backs } from "./backs.ts";
import { model } from "./model.ts";

const tile = (id: string) => { const { models, plain, street, standing, levels, walls, made } = model(id); return { look: backs([...models, plain, street], [], standing), levels, walls, made }; };
type Tile = ReturnType<typeof tile>;

/** Walks from place to place, and gives back how far up the last one is from the first. */
function walk({ walls, levels }: Tile, [first, ...rest]: Pt[]) {
  let at = first, z = levels.at(...at);
  const from = z;
  assert.ok(walls.free(...at, 0.35, z), `no room at the start: ${at}`);
  for (const to of rest) {
    at = walls.walk(at, to[0] - at[0], to[1] - at[1], 0.35, z); z = walls.z;
    assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 0.4, `stopped at ${at.map((v) => v.toFixed(1))}, ${(z - from).toFixed(2)} up, on the way to ${to.map((v) => v.toFixed(1))}`);
  }
  return z - from;
}

/** Looks round from every place to stand in a room. Everything there must show its front. */
function whole({ look, levels, walls }: Tile, name: string, spots: Pt[], least: number) {
  const here = spots.filter((p) => walls.free(...p, 0.35));
  assert.ok(here.length > least, `only ${here.length} places in ${name}`);
  const holes = look({ spots: here, floor: levels.at, slopes: [-0.3, 0, 0.35, 1, 2.5] }).filter((b) => b.times > 8);
  assert.deepEqual(holes.map((b) => `${name}: ${b.times} rays at ${b.at.map((v) => v.toFixed(1))} from ${b.from.map((v) => v.toFixed(1))}`), []);
}
const grid = (p: (u: number, v: number) => Pt, u0: number, v0: number, u1: number, v1: number, step = 0.8) => { const r: Pt[] = []; for (let u = u0; u <= u1; u += step) for (let v = v0; v <= v1; v += step) r.push(p(u, v)); return r; };

const nw = tile("nw"), hall = plan([-560.45, 278.55], -0.0135);
const near = (a: number, b: number, e = 0.15) => assert.ok(Math.abs(a - b) < e, `${a.toFixed(2)} up, not ${b}`);

for (const s of [-2.75, 0, 2.75]) test(`you can walk through the front door at ${s} into the Victoria Hall`, () => {
  near(walk(nw, [hall(s, 4), hall(s, 9), hall(s, 24.4), hall(s, 28), hall(0, 32), hall(0, 50)]), 0);
});
test("you can walk from the hall on to the platform and up to the organ", () => {
  for (const e of [-1, 1]) near(walk(nw, [hall(0, 38), hall(e * 8.2, 38), hall(e * 8.2, 53.4), hall(0, 53.4), hall(0, 56), hall(0, 64.2)]), 1.1 + 5 * 0.42);
});
test("you can walk round the statues in the vestibule", () => {
  for (const e of [-1, 1]) walk(nw, [hall(0, 15.4), hall(e * 5.5, 15.4), hall(e * 6.6, 13.2), hall(e * 8.6, 14.6)]);
});
test("nobody in the Town Hall can see the back of a wall", () => {
  whole(nw, "vestibule", grid(hall, -9, 7.6, 9, 25), 150);
  whole(nw, "Victoria Hall", grid(hall, -10.5, 25.7, 10.5, 66), 700);
});

const east = tile("e"), church = (u: number, v: number): Pt => [313.18 + 0.99908 * u + 0.0429 * v, -255.76 - 0.0429 * u + 0.99908 * v];
test("you can walk from Kirkgate through the tower into the Minster, and up nine steps to the altar", () => {
  near(walk(east, [church(25.35, 28), church(25.35, 22), church(25.35, 13), church(25.35, 5.35), church(38, 5.35), church(44.2, 5.35), church(47.4, 5.35)]), 1.44 + 0.32 - (east.levels.at(...church(25.35, 28)) - east.levels.at(...church(25.35, 22)) + 0.32));
});
test("you can walk down the nave of the Minster and round by its aisles", () => {
  near(walk(east, [church(25.35, 5.35), church(5.4, 5.35), church(4, 7.4), church(3.6, 12.6), church(18, 12.6), church(25.35, 12.6), church(33, 12.6), church(44.5, 12.6)]), 0);
  near(walk(east, [church(25.35, 5.35), church(5.4, 5.35), church(4, 3.3), church(3.6, -2.2), church(19, -2.2)]), 0);
  near(walk(east, [church(25.35, 5.35), church(31.95, 5.35), church(32.05, 0.2), church(32.5, -2), church(45, -2), church(45, -0.2)]), 0);
});
test("nobody in the Minster can see the back of a wall", () => {
  whole(east, "porch", grid(church, 22, 15.6, 28.8, 23.2, 0.7), 50);
  whole(east, "nave", grid(church, 1, -3.3, 30, 14, 0.8), 200);
  whole(east, "chancel", grid(church, 30.2, -3.3, 50, 14, 0.8), 150);
});

const middle = tile("c"), trinity = (u: number, v: number): Pt => [-164.42 + 0.984 * u - 0.178 * v, -146.24 + 0.178 * u + 0.984 * v];
test("you can walk into Holy Trinity Church by the west door, up to the altar, and down both aisles", () => {
  walk(middle, [trinity(-2.5, 6.7), trinity(3, 6.7), trinity(26, 6.7), trinity(28.2, 6.7)]);
  for (const v of [2, 11.4]) near(walk(middle, [trinity(3, 6.7), trinity(5.9, 6.7), trinity(5.9, v), trinity(25, v)]), 0);
});
test("nobody in Holy Trinity Church can see the back of a wall", () => {
  whole(middle, "Holy Trinity Church", grid(trinity, 0.8, 0.8, 30.5, 12.6, 0.7), 250);
});

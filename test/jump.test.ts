import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import type { City } from "../src/city/types.ts";
import { Walker } from "../src/move/walker.ts";
import { Walls } from "../src/move/walls.ts";

test("space jumps about a metre and lands again; holding it keeps hopping", () => {
  const on: Record<string, (e: unknown) => void> = {};
  Object.assign(globalThis, { addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, matchMedia: () => ({ matches: true }) });
  const city = { board: [0, 0, 40, 40], trees: [], buildings: [], streets: [], arcades: [] } as unknown as City;
  const camera = new PerspectiveCamera(), canvas = { addEventListener() {}, clientWidth: 100, clientHeight: 100 } as unknown as HTMLCanvasElement;
  const walker = new Walker(camera, canvas, city, new Walls(city), () => 0, () => {});
  walker.drop([20, 20], () => {});
  walker.step(performance.now());
  const key = { code: "Space", key: " ", preventDefault() {} }, floor = camera.position.y;
  const hop = (hold: boolean, seconds: number) => {
    on.keydown(key);
    if (!hold) on.keyup(key); // over before the next frame
    const start = performance.now(), ys: number[] = [];
    for (let t = 0; t < seconds; t += 1 / 60) { walker.step(start + t * 1000); ys.push(camera.position.y - floor); }
    on.keyup(key);
    return ys;
  };
  const once = hop(false, 1.2);
  assert.ok(Math.max(...once) > 0.9 && Math.max(...once) < 1.1, `${Math.max(...once)}`);
  assert.equal(once.at(-1), 0);
  assert.equal(walker.step(performance.now() + 5000), false); // back to idle, so drawing stops
  const many = hop(true, 3);
  assert.ok(many.filter((y, i) => i > 0 && y === 0).length >= 3);
});

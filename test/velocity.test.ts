import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { model } from "./model.ts";

const { walls: w, levels } = model("ssw");

test("a walkway leads from the path to each front door of Velocity, and its rails hold", () => {
  const go = (path: Pt[]) => {
    let at = path[0], h = levels.at(...at, 3);
    for (const to of path.slice(1)) { at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, h); h = w.z; }
    return { at, h };
  };
  const walks: Record<string, Pt[]> = {
    east: [[-397.2, -908.4], [-403.2, -905.95], [-414.9, -897.9]],
    west: [[-395.2, -916.6], [-401.4, -918.75], [-427.6, -926.8]],
    south: [[-388.3, -924.6], [-389.1, -930.6], [-391.2, -946.6]],
  };
  for (const [name, path] of Object.entries(walks)) {
    const { at, h } = go(path), end = path[path.length - 1];
    assert.ok(Math.hypot(at[0] - end[0], at[1] - end[1]) < 0.6, `${name}: stopped at ${at.map((v) => v.toFixed(1))}, height ${h.toFixed(2)}`);
    assert.ok(Math.abs(h - 5) < 0.1, `${name}: height ${h.toFixed(2)}`);
    // Over the side is not possible.
    const [a, b] = [path[1], end], l = Math.hypot(b[0] - a[0], b[1] - a[1]), mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const s of [-3, 3]) { const p = w.walk(mid, (-(b[1] - a[1]) / l) * s, ((b[0] - a[0]) / l) * s, 0.35, 5); assert.ok(Math.hypot(p[0] - mid[0], p[1] - mid[1]) < 1.2, `${name}: over the rail`); }
  }
});

test("the drive passes under the walkway", () => {
  const p = w.walk([-416.6, -911], 5.2, -15, 0.35, levels.at(-416.6, -911, 2.2));
  assert.ok(w.z < 3, `height ${w.z}`);
  assert.ok(Math.hypot(p[0] + 411.4, p[1] + 926) < 1, `stopped at ${p.map((v) => v.toFixed(1))}`);
});

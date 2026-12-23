import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { model } from "./model.ts";

const { walls: w, levels, made } = model("e");
/** Walks from place to place in straight lines. Gives the heights on the way, or says where it stopped. */
function go(name: string, [first, ...rest]: Pt[]) {
  assert.ok(w.free(...first, 0.35), `${name}: no room at the start`);
  let at = first, z = levels.at(...first);
  const heights = [z];
  for (const to of rest) {
    for (let k = 0; k < 400 && Math.hypot(at[0] - to[0], at[1] - to[1]) > 0.3; k++) {
      const d = Math.hypot(to[0] - at[0], to[1] - at[1]), s = Math.min(1, 0.3 / d), next = w.walk(at, (to[0] - at[0]) * s, (to[1] - at[1]) * s, 0.35, z);
      if (Math.hypot(next[0] - at[0], next[1] - at[1]) < 0.01) break;
      assert.ok(Math.abs(w.z - z) < 0.62, `${name}: a step of ${(w.z - z).toFixed(2)} m at ${next.map((v) => v.toFixed(1))}`);
      at = next; z = w.z;
      heights.push(z);
    }
    assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 1, `${name}: stopped at ${at.map((v) => v.toFixed(1))} on the way to ${to}`);
  }
  return heights;
}

test("the steps go up from Eastgate through the gardens and the square to the arch of Quarry House", () => {
  const up = go("from Eastgate", [[384, 122], [401, 121], [416, 119.4], [421, 118.9], [441, 123.6], [452, 124.4], [474, 122.6], [481, 117.8], [488, 117.2], [495, 116.6], [533, 114], [560, 109], [600, 104.6], [634, 100.2], [648.5, 98.4], [651.6, 98]]);
  assert.ok(up[0] < 4.5 && up.at(-1)! > 12.5, `from ${up[0]} to ${up.at(-1)}`);
  go("beside the theatre", [[399, 97.5], [404, 100.5], [422, 111.6], [433, 118.4], [441, 123.6]]);
  go("to the college", [[393, 143.9], [401, 143], [417, 141.1], [430, 139.6], [437.2, 143.5], [438.4, 158], [446, 165]]);
});

test("both halls of the bus station can be walked through, and the gates to the stands are shut", () => {
  go("the bus hall, from street to street", [[356, 44], [355.2, 36], [354.8, 30], [354.8, -40], [357.1, -76], [357.1, -80], [357.4, -84.5], [357.4, -92]]);
  go("across to the coaches and out", [[354.6, -3.7], [345, -3.7], [339, 0], [325.4, 14], [324.6, 27], [321.8, 31.4], [320, 33.6]]);
  go("out to the bays", [[343, -4], [341.8, -8], [341.7, -12], [341.4, -40]]);
  const at = w.walk([357.4, 1.4], 8, 0, 0.35, levels.at(357.4, 1.4));
  assert.ok(at[0] < 361, `went through a gate to ${at}`);
});

test("the front of the theatre, St Peter's Square and the street past the conservatoire are open", () => {
  go("under the front", [[390, 82], [399.5, 86.4], [406.5, 74.6], [402, 70]]);
  go("the striped path", [[441, -0.2], [478, -10]]);
  go("under the bridge", [[527, -16], [528.6, -12], [528.2, 2], [529.3, 13], [524.6, 17], [525, 33], [518, 39.8], [517, 46], [506, 64]]);
  go("the ballet", [[577, -36], [578, -20], [579.5, -8], [586, -5]]);
});

test("the model of the east side stays light", () => {
  let n = 0;
  for (const l of made.slice(1)) l.group.traverse((o) => { const g = (o as { geometry?: { getAttribute(k: string): { count: number } }; isMesh?: boolean }); if (g.isMesh) n += g.geometry!.getAttribute("position").count / 3; });
  console.log(`# ${n} triangles`);
  assert.ok(n < 80000, `${n} triangles`);
});

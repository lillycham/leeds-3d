import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { model } from "./model.ts";

type Way = Record<string, [x: number, y: number][]>;
/** Walks each way, and gives the places where the walker stuck. */
function walk(id: string, ways: Way) {
  const { walls: w, levels } = model(id), stuck: string[] = [];
  w.board = [-816, -787, 816, 788]; // some of these go on into the next tile
  for (const [name, [first, ...rest]] of Object.entries(ways)) for (const [way, path] of [["there", [first, ...rest]], ["back", [first, ...rest].reverse()]] as const) {
    let at: Pt = path[0], z = levels.at(...at);
    if (!w.free(...at, 0.35, z)) stuck.push(`${name}, ${way}: no room at ${at}`);
    for (const to of path.slice(1)) {
      at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, z); z = w.z;
      if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 1) { stuck.push(`${name}, ${way}: stopped at ${at.map((v) => v.toFixed(1))}, ${z.toFixed(1)} up, on the way to ${to}`); break; }
    }
  }
  return { stuck, w, levels };
}

test("Leeds Bridge and Centenary Bridge can be crossed both ways, and nobody walks off them", () => {
  const { stuck, w, levels } = walk("s", {
    "Leeds Bridge, the road": [[-21, -419], [-24.1, -412.9], [-35, -391], [-47.4, -367], [-51, -360]],
    "Leeds Bridge, the east pavement": [[-18.3, -410], [-31, -385], [-41.8, -363.6]],
    "Centenary Bridge": [[211.4, -390], [216.9, -375.1], [225.6, -351.6], [234.6, -327.6], [235.1, -312], [235.6, -305]],
  });
  assert.deepEqual(stuck, []);
  // Over the side of each: the parapet holds.
  for (const [x, y, dx, dy] of [[-35, -391, 25, 13], [-35, -391, -25, -13], [225.6, -351.6, 12, -5], [225.6, -351.6, -12, 5]]) {
    const z = levels.at(x, y), at = w.walk([x, y], dx, dy, 0.35, z);
    assert.ok(Math.abs(w.z - z) < 0.6 && Math.hypot(at[0] - x, at[1] - y) < 10, `${at.map((v) => v.toFixed(1))}, ${w.z.toFixed(1)} up`);
  }
});

test("Crown Point Bridge can be crossed on both sides, and the dam and the water cannot", () => {
  const { stuck, w } = walk("se", {
    "the road": [[385.0, -489.8], [399.1, -463.3], [425.0, -414.7], [444.7, -374.3], [454.3, -354.5]],
    "the east pavement": [[397.4, -480.3], [402.3, -473.8], [429.9, -417.1], [454.0, -367.7], [456.1, -359.8]],
    "the west pavement": [[386.7, -475.0], [387.9, -466.8], [415.5, -410.1], [435.2, -369.7], [447.2, -355.5]],
  });
  assert.deepEqual(stuck, []);
  for (const p of [[440, -420], [510, -440], [530, -465], [500, -505]] as Pt[]) assert.equal(w.free(...p, 0.35), false, `${p} is dry`);
});

test("one can walk round the Minster, up its steps, and into Penny Pocket Park", () => {
  const { stuck } = walk("e", {
    "round the church": [[340, -219], [340, -226], [340, -229.2], [309.5, -230.5], [309, -262], [324, -269.5], [350, -268], [374.5, -262], [374.5, -240], [374.5, -232.5], [366.7, -230.6], [342, -229]],
    "the park from Church Lane": [[361, -204.6], [366.7, -204.6], [374.6, -198.4], [382.8, -186.2], [409.5, -176]],
    "Kirkgate": [[312, -213], [359.3, -215.7], [380.8, -217.3]],
  });
  assert.deepEqual(stuck, []);
});

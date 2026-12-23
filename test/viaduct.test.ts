import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { model } from "./model.ts";

test("every street under the railway can be walked, and the closed arches cannot", () => {
  const { walls: w, made } = model();
  w.board = [-816, -787, 816, 788]; // the line goes on into the next tiles
  const routes: Record<string, Pt[]> = {
    "Briggate": [[-80, -266], [-80, -275], [-79, -291]],
    "Church Lane": [[361.5, -148], [363, -155], [361, -164]],
    "Duke Street, west": [[474, -118], [474, -140]],
    "Duke Street, east": [[494, -112], [494, -133]],
    "Brick Street": [[565, -92], [567, -110]],
    "St Peter's Street": [[650, -70], [651, -88]],
    "Marsh Lane": [[696, -60], [681, -72], [669, -86]],
    "Call Lane": [[14, -231], [10.5, -255], [9.7, -259]],
    "Crown Street": [[86, -214], [80, -232], [76.5, -244], [75, -252]],
    "Assembly Street": [[147.5, -198.5], [152, -208.5]],
    "Kirkgate": [[226, -169], [240, -179], [247, -185], [262, -190.5]],
    "Cross York Street": [[263, -169], [259.2, -183], [262, -188.5]],
  };
  const stuck: string[] = [];
  for (const [name, [first, ...rest]] of Object.entries(routes)) {
    let at = first;
    assert.ok(w.free(...at, 0.35), `${name}: no room at the start`);
    for (const to of rest) {
      at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35);
      if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 1) { stuck.push(`${name}: stopped at ${at.map((v) => v.toFixed(1))} on the way to ${to}`); break; }
    }
  }
  assert.deepEqual(stuck, []);
  const shut = w.walk([120, -205], 7, -20, 0.35);
  assert.ok(shut[1] > -216, `walked through an arch to ${shut}`);
  const names = made.flatMap((l) => l.signs ?? []).map((s) => s.shop?.name);
  for (const n of ["Orchid Lounge", "Fracqture"]) assert.ok(names.includes(n), `${n} has no sign`);
});

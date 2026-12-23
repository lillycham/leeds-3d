import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { model } from "./model.ts";

test("Leeds Bridge can be walked over the river, and the river cannot", () => {
  const { walls: w, levels } = model("s"), over = (path: Pt[]) => {
    let at = path[0], z = levels.at(...at);
    for (const to of path.slice(1)) { at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, z); z = w.z; }
    return { at, z };
  };
  const far = over([[-48.5, -363], [-46, -370], [-26, -409], [-22, -417]]);
  assert.ok(Math.hypot(far.at[0] + 22, far.at[1] + 417) < 1.5, `stopped at ${far.at.map((v) => v.toFixed(1))}`);
  assert.equal(w.free(-24, -377, 0.35), false);
});

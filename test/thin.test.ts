import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Mesh, PerspectiveCamera } from "three";
import { ink, paper } from "../src/paper.ts";
import { thin } from "../src/thin.ts";
import { model } from "./model.ts";

test("thinning keeps every face, and drops only small ones from far away", () => {
  const { models, plain, street, air } = model("nw"), groups = [...models, plain, street, air];
  const count = (os: Group[]) => os.reduce((n, g) => n + g.children.reduce((s, o) => s + (o instanceof Mesh && o.material === paper ? o.geometry.getAttribute("position").count : 0), 0), 0);
  const area = (g: Group, drawn: boolean) => { let s = 0; for (const o of g.children) if (o instanceof Mesh && (o.visible || !drawn)) { const p = o.geometry.getAttribute("position").array, n = drawn ? o.geometry.drawRange.count : p.length / 3; for (let i = 0; i < n * 3; i += 9) { const u = [3, 4, 5].map((k) => p[i + k] - p[i + k - 3]), v = [6, 7, 8].map((k) => p[i + k] - p[i + k - 6]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } } return s; };
  const before = count(groups), less = thin(groups, [paper, ink]), all = area(less.group, false), camera = new PerspectiveCamera(62);
  assert.equal(count([less.group]), before);
  assert.equal(count(groups), 0);
  const drawn = () => less.group.children.reduce((s, o) => s + (o instanceof Mesh && o.visible ? o.geometry.drawRange.count : 0), 0);
  camera.position.set(500, 2, 0); // about a kilometre from the middle of the tile
  less.update(camera, 1800);
  assert.ok(drawn() < before * 0.5, `${drawn()} of ${before} points`);
  assert.ok(area(less.group, true) > all * 0.95);
});

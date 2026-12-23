import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import type { City } from "../src/city/types.ts";
import { Walker } from "../src/move/walker.ts";
import { Walls } from "../src/move/walls.ts";

const SIZE = 2000;
/** A walker on an empty board, with a clock and keys that the test drives. */
function rig(fps = 60, wall?: number) {
  const on: Record<string, (e: unknown) => void> = {}, look: Record<string, (e: unknown) => void> = {};
  Object.assign(globalThis, { addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, matchMedia: () => ({ matches: true }) });
  const canvas = { addEventListener: (n: string, f: (e: unknown) => void) => { look[n] = f; }, clientWidth: 1000, clientHeight: 1000 } as unknown as HTMLCanvasElement;
  Object.assign(globalThis, { document: { pointerLockElement: canvas } });
  const buildings = wall === undefined ? [] : [{ polys: [[[[0, wall], [SIZE, wall], [SIZE, wall + 5], [0, wall + 5]]]] }];
  const city = { board: [0, 0, SIZE, SIZE], trees: [], buildings, streets: [], arcades: [] } as unknown as City;
  const camera = new PerspectiveCamera(), walker = new Walker(camera, canvas, city, new Walls(city), () => 0, () => {});
  walker.drop([1000, 1000], () => {});
  walker.step(performance.now());
  let now = performance.now() + 1;
  const floor = camera.position.y;
  const key = (code: string, down = true) => on[down ? "keydown" : "keyup"]({ code, key: code.startsWith("Shift") ? "Shift" : code, preventDefault() {} });
  /** Runs for a while and returns [height off the ground, speed] for each frame. */
  const run = (seconds: number, each = () => {}) => Array.from({ length: Math.round(seconds * fps) }, () => {
    each();
    const a = camera.position.clone();
    now += 1000 / fps;
    walker.step(now);
    const b = camera.position;
    return { up: b.y - floor, speed: Math.hypot(b.x - a.x, b.z - a.z) * fps };
  });
  const turn = (radians: number) => look.pointermove({ movementX: radians / 0.0022, movementY: 0, pointerType: "mouse" });
  return { walker, camera, key, run, turn, idle: () => !walker.step((now += 1000)) };
}

test("space jumps about a metre and lands again; holding it keeps hopping", () => {
  const w = rig();
  w.key("Space"); w.key("Space", false); // over before the next frame
  const once = w.run(1.2).map((f) => f.up);
  assert.ok(Math.max(...once) > 0.95 && Math.max(...once) < 1.1, `${Math.max(...once)}`);
  assert.equal(once.at(-1), 0);
  assert.ok(w.idle()); // so drawing stops
  w.key("Space");
  const many = w.run(3).map((f) => f.up);
  assert.ok(many.filter((y, i) => i > 0 && y < many[i - 1] && y <= (many[i + 1] ?? 9)).length >= 3);
});

test("a walker gets up to speed, and slides to a stop", () => {
  const w = rig();
  w.key("KeyW");
  assert.ok(Math.abs(w.run(1).at(-1)!.speed - 4) < 0.1);
  w.key("ShiftLeft");
  assert.ok(Math.abs(w.run(1.5).at(-1)!.speed - 10) < 0.2);
  w.key("KeyW", false); w.key("ShiftLeft", false);
  const z = w.camera.position.z;
  w.run(2);
  const slid = z - w.camera.position.z;
  assert.ok(slid > 1 && slid < 3, `${slid}`);
  assert.ok(w.idle());
});

test("strafe jumps gain speed, by the same amount at any frame rate; plain jumps do not", () => {
  const hop = (fps: number, strafe: boolean) => {
    const w = rig(fps);
    w.key("ShiftLeft"); w.key("KeyW");
    w.run(1.5);
    w.key("Space");
    if (!strafe) return w.run(5).at(-1)!.speed;
    w.key("KeyW", false);
    // Half a second each way: hold a side, and turn into it.
    let right = false;
    for (let k = 0; k < 10; k++) {
      right = !right;
      w.key("KeyD", right); w.key("KeyA", !right);
      w.run(0.5, () => w.turn(((right ? 1 : -1) * 2) / fps));
    }
    return w.run(0.1).at(-1)!.speed;
  };
  assert.ok(Math.abs(hop(60, false) - 10) < 0.3);
  const [slow, fast] = [hop(60, true), hop(120, true)];
  assert.ok(slow > 12.5, `${slow}`);
  assert.ok(Math.abs(slow - fast) < 0.6, `${slow} ${fast}`);
});

test("a wall takes the speed that goes into it, and pushing along it is a little faster than running", () => {
  const w = rig(60, 1005);
  w.key("ShiftLeft"); w.key("KeyW");
  w.run(2);
  assert.ok(w.camera.position.z > -1004.7);
  assert.ok(w.run(0.2).at(-1)!.speed < 0.05);
  w.key("KeyD");
  const along = w.run(1.5).at(-1)!.speed;
  // Acceleration looks at the speed along the keys, which point half into the wall. Quake and Source do the same.
  assert.ok(along > 10 && along < 14, `${along}`);
});

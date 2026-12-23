import { type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { distance } from "../city/line.ts";
import type { City, Pt } from "../city/types.ts";
import type { Walls } from "./walls.ts";

const EYE = 1.65;
const RADIUS = 0.35;
const PACE = 4; // m/s: brisker than life, or the board feels endless
const RUN = 10;
// Movement as in the Source engine, with its numbers. One of its units is 0.01905 m.
// In the air only the speed along the keys is limited, not the whole. So a turn into a strafe adds speed, and a jump on landing keeps it.
const UNIT = 0.01905, TICK = 0.015; // s. A fixed step, or a faster screen would gain more speed
const FRICTION = 4, STOP = 100 * UNIT, ACCELERATE = 10, AIR = 30 * UNIT, GRAVITY = 800 * UNIT, FASTEST = 3500 * UNIT;
const TURN = 1.7; // radians a second with the cursor right at the edge
const FLIGHT = 1500; // ms
const HOP = 5.63; // m/s: about a metre up, which stays under the yard ceilings
const KEYS: Record<string, [forward: number, right: number]> = {
  KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0],
  KeyA: [0, -1], ArrowLeft: [0, -1], KeyD: [0, 1], ArrowRight: [0, 1],
};

/** 0 across the middle of the view, rising to 1 (or falling to -1) over the outer sixth. */
const edge = (t: number) => Math.max(0, Math.min(1, (t - 0.84) * 6)) - Math.max(0, Math.min(1, (0.16 - t) * 6));

type View = { pos: Vector3; yaw: number; pitch: number; fov: number };

/** Eye-level movement. The owner calls step() each frame while it returns true. */
export class Walker {
  mode: "off" | "flying" | "walking" = "off";
  private at: Pt = [0, 0];
  private z = 0;
  private yaw = 0; // 0 looks north, positive turns left
  private pitch = 0;
  private held = new Set<string>();
  private lift = 0; // metres off the ground
  private rise = 0;
  private hop = false; // Space went down since the last tick
  private vel: Pt = [0, 0];
  private owed = 0; // seconds not yet stepped
  private was = new Vector3(); // the eye one tick ago
  private drift: [x: number, y: number] = [0, 0];
  private flight?: { from: View; to: View; start: number; then: () => void };
  private last = 0;
  private streetCache?: { x: number; y: number; count: number; name: string };
  private camera: PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private city: City;
  private walls: Walls;
  private height: (x: number, y: number, from?: number) => number;
  private ask: () => void;

  constructor(camera: PerspectiveCamera, canvas: HTMLCanvasElement, city: City, walls: Walls, height: (x: number, y: number, from?: number) => number, ask: () => void) {
    [this.camera, this.canvas, this.city, this.walls, this.height, this.ask] = [camera, canvas, city, walls, height, ask];
    addEventListener("keydown", (e) => {
      if (this.mode === "walking" && e.key === "Shift") this.held.add(e.code);
      if (this.mode !== "walking" || !(KEYS[e.code] || e.code === "Space") || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (!this.moving) this.last = performance.now();
      this.held.add(e.code);
      if (e.code === "Space" && !e.repeat && !this.lift) this.hop = true; // a quick tap can be over before the next frame
      ask();
    });
    addEventListener("keyup", (e) => this.held.delete(e.code));
    addEventListener("blur", () => { this.held.clear(); this.drift = [0, 0]; });
    canvas.addEventListener("pointermove", (e) => {
      if (this.mode !== "walking") return;
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return; // some browsers report a jump on lock
      const locked = document.pointerLockElement === canvas;
      // Without the lock the cursor can run out of window, so near the edges the view keeps turning by itself.
      const still = !this.moving;
      this.drift = locked || e.pointerType !== "mouse" ? [0, 0] : [edge(e.offsetX / canvas.clientWidth), edge(e.offsetY / canvas.clientHeight)];
      if (still && this.moving) this.last = performance.now();
      const k = locked ? 0.0022 : 2.4 / canvas.clientWidth;
      this.look(e.movementX * k, e.movementY * k);
      ask();
    });
    canvas.addEventListener("pointerleave", () => { this.drift = [0, 0]; });
  }

  /** Flies down to the closest standing room and looks along the street. False if there is none. */
  drop(near: Pt, arrived: () => void) {
    const spot = this.walls.spot(near, RADIUS);
    if (!spot) return false;
    this.at = spot;
    this.z = this.height(...spot);
    this.halt();
    this.yaw = this.along(spot);
    this.pitch = 0.04;
    const to: View = { pos: this.eye(), yaw: this.yaw, pitch: this.pitch, fov: 62 };
    this.fly(to, () => { this.mode = "walking"; this.place(); arrived(); });
    return true;
  }

  leave(pos: Vector3, target: Vector3, fov: number, landed: () => void) {
    this.held.clear();
    this.drift = [0, 0];
    this.halt();
    const d = target.clone().sub(pos).normalize();
    this.fly({ pos: pos.clone(), yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y), fov }, () => { this.mode = "off"; landed(); });
  }

  /** The named street, arcade or yard underfoot. */
  get street() {
    const c = this.streetCache;
    if (c && c.count === this.city.streets.length && Math.hypot(this.at[0] - c.x, this.at[1] - c.y) < 0.5) return c.name;
    let best = "", d = Infinity;
    for (const s of this.city.streets) {
      if (!s.name) continue;
      const off = distance(this.at, s.line) - s.w / 2;
      if (off < 4 && off < d) { d = off; best = s.name; }
    }
    this.streetCache = { x: this.at[0], y: this.at[1], count: this.city.streets.length, name: best };
    return best;
  }

  step(now: number): boolean {
    if (this.flight) {
      const { from, to, start, then } = this.flight;
      const t = Math.min(1, (now - start) / FLIGHT), k = t * t * (3 - 2 * t);
      this.camera.position.lerpVectors(from.pos, to.pos, k);
      const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
      this.camera.rotation.set(from.pitch + (to.pitch - from.pitch) * k, from.yaw + turn * k, 0, "YXZ");
      this.lens(from.fov + (to.fov - from.fov) * k);
      if (t < 1) return true;
      this.flight = undefined;
      then();
      return false;
    }
    if (this.mode !== "walking" || !this.moving) return false;
    const dt = Math.min(0.1, Math.max(0, now - this.last) / 1000);
    this.last = now;
    if (this.drift[0] || this.drift[1]) this.look(this.drift[0] * TURN * dt, this.drift[1] * TURN * 0.5 * dt);
    for (this.owed += dt; this.owed >= TICK; this.owed -= TICK) this.tick();
    if (!this.moving) { this.was = this.eye(); this.owed = 0; }
    this.place();
    return true;
  }

  /** One step of Source's walk: jump, friction, acceleration, move, gravity. A jump comes before friction, so a hop on landing loses nothing. */
  private tick() {
    this.was = this.eye();
    if (!this.lift && (this.hop || this.held.has("Space"))) { this.rise = HOP; this.lift = 1e-6; }
    this.hop = false;
    const air = this.lift > 0, speed = Math.hypot(...this.vel);
    if (!air && speed) {
      const left = Math.max(0, speed - Math.max(speed, STOP) * FRICTION * TICK) / speed;
      this.vel = [this.vel[0] * left, this.vel[1] * left];
    }
    let f = 0, r = 0;
    for (const k of this.held) if (KEYS[k]) { f += KEYS[k][0]; r += KEYS[k][1]; }
    const l = Math.hypot(f, r);
    if (l) {
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x = (-s * f + c * r) / l, y = (c * f + s * r) / l;
      const wish = this.held.has("ShiftLeft") || this.held.has("ShiftRight") ? RUN : PACE;
      const room = (air ? Math.min(wish, AIR) : wish) - (this.vel[0] * x + this.vel[1] * y);
      const add = Math.max(0, Math.min(room, ACCELERATE * wish * TICK));
      this.vel = [this.vel[0] + x * add, this.vel[1] + y * add];
    }
    const v = Math.hypot(...this.vel);
    if (v) {
      const k = Math.min(1, FASTEST / v), dx = this.vel[0] * k * TICK, dy = this.vel[1] * k * TICK, [x, y] = this.at, z = this.z;
      this.at = this.walls.walk(this.at, dx, dy, RADIUS, this.z);
      this.z = this.height(...this.at, this.z);
      if (this.lift) this.lift = Math.max(0, this.lift + z - this.z); // in the air the height holds while the ground slopes away
      // A wall takes the speed that went into it and leaves the rest.
      const mx = this.at[0] - x, my = this.at[1] - y;
      if (Math.hypot(mx - dx, my - dy) > 1e-9) { const n = Math.min(1, (v * k * TICK) / (Math.hypot(mx, my) || 1)); this.vel = [(mx * n) / TICK, (my * n) / TICK]; }
    }
    if (air) {
      this.lift = Math.max(0, this.lift + this.rise * TICK - (GRAVITY * TICK * TICK) / 2);
      this.rise = this.lift ? this.rise - GRAVITY * TICK : 0;
    }
  }

  private halt() {
    this.lift = this.rise = this.owed = 0;
    this.hop = false;
    this.vel = [0, 0];
    this.was = this.eye();
  }

  private get moving() {
    return this.lift > 0 || this.hop || this.vel[0] !== 0 || this.vel[1] !== 0 || this.drift[0] !== 0 || this.drift[1] !== 0 || [...this.held].some((k) => KEYS[k]);
  }

  private look(right: number, down: number) {
    this.yaw -= right;
    this.pitch = Math.max(-1.2, Math.min(1.35, this.pitch - down));
    this.place();
  }

  private eye() {
    return new Vector3(this.at[0], this.z + EYE + this.lift, -this.at[1]);
  }

  /** Puts the camera between the last two ticks, so motion is smooth at any frame rate. */
  private place() {
    this.camera.position.lerpVectors(this.was, this.eye(), this.owed / TICK);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  private lens(fov: number) {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  private fly(to: View, then: () => void) {
    const e = this.camera.rotation.clone().reorder("YXZ");
    const from: View = { pos: this.camera.position.clone(), yaw: e.y, pitch: e.x, fov: this.camera.fov };
    const start = matchMedia("(prefers-reduced-motion: reduce)").matches ? -Infinity : performance.now();
    this.mode = "flying";
    this.flight = { from, to, start, then };
    this.ask();
  }

  /** The heading of the nearest street, whichever way is closer to where the camera already looks. */
  private along(p: Pt) {
    let d = Infinity, a = 0;
    for (const s of this.city.streets)
      for (let i = 1; i < s.line.length; i++) {
        const [q, r] = [s.line[i - 1], s.line[i]], off = distance(p, [q, r]);
        if (off < d) { d = off; a = Math.atan2(-(r[0] - q[0]), r[1] - q[1]); }
      }
    const now = this.camera.rotation.clone().reorder("YXZ").y;
    return Math.cos(a - now) >= 0 ? a : a + Math.PI;
  }
}

import { type PerspectiveCamera, Vector3 } from "three";
import type { Height } from "../city/ground.ts";
import { distance } from "../city/line.ts";
import type { City, Pt } from "../city/types.ts";
import type { Walls } from "./walls.ts";

const EYE = 1.65;
const RADIUS = 0.35;
const PACE = 4; // m/s: brisker than life, or the board feels endless
const RUN = 10;
const TURN = 1.7; // radians a second with the cursor right at the edge
const FLIGHT = 1500; // ms
const HOP = 5, FALL = 12; // m/s, m/s2: about a metre up, which stays under the yard ceilings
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
  private drift: [x: number, y: number] = [0, 0];
  private flight?: { from: View; to: View; start: number; then: () => void };
  private last = 0;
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
      if (e.code === "Space" && !this.lift) this.rise = HOP; // here, not in step(): a quick tap can be over before the next frame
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
    this.lift = this.rise = 0;
    this.yaw = this.along(spot);
    this.pitch = 0.04;
    const to: View = { pos: this.eye(), yaw: this.yaw, pitch: this.pitch, fov: 62 };
    this.fly(to, () => { this.mode = "walking"; this.place(); arrived(); });
    return true;
  }

  leave(pos: Vector3, target: Vector3, fov: number, landed: () => void) {
    this.held.clear();
    this.drift = [0, 0];
    const d = target.clone().sub(pos).normalize();
    this.fly({ pos: pos.clone(), yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y), fov }, () => { this.mode = "off"; landed(); });
  }

  /** The named street, arcade or yard underfoot. */
  get street() {
    let best = "", d = Infinity;
    for (const s of this.city.streets) {
      if (!s.name) continue;
      const off = distance(this.at, s.line) - s.w / 2;
      if (off < 4 && off < d) { d = off; best = s.name; }
    }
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
    let f = 0, r = 0;
    for (const k of this.held) if (KEYS[k]) { f += KEYS[k][0]; r += KEYS[k][1]; }
    if (this.lift || this.rise) {
      this.lift = Math.max(0, this.lift + this.rise * dt - (FALL * dt * dt) / 2);
      this.rise = this.lift ? this.rise - FALL * dt : this.held.has("Space") ? HOP : 0; // hold it to keep hopping
      this.place();
    }
    const l = Math.hypot(f, r);
    if (l) {
      const v = ((this.held.has("ShiftLeft") || this.held.has("ShiftRight") ? RUN : PACE) * dt) / l;
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      this.at = this.walls.walk(this.at, (-s * f + c * r) * v, (c * f + s * r) * v, RADIUS, this.z);
      this.z = this.height(...this.at, this.z);
      this.place();
    }
    return true;
  }

  private get moving() {
    return this.lift > 0 || this.rise > 0 || this.drift[0] !== 0 || this.drift[1] !== 0 || [...this.held].some((k) => KEYS[k]);
  }

  private look(right: number, down: number) {
    this.yaw -= right;
    this.pitch = Math.max(-1.2, Math.min(1.35, this.pitch - down));
    this.place();
  }

  private eye() {
    return new Vector3(this.at[0], this.z + EYE + this.lift, -this.at[1]);
  }

  private place() {
    this.camera.position.copy(this.eye());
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

import { type Box3, Color, DirectionalLight, HemisphereLight, Matrix4, type Object3D, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { Font, type FontData } from "three/addons/loaders/FontLoader.js";
import { groundHeight, plinth } from "./city/ground.ts";
import type { City } from "./city/types.ts";
import { Levels } from "./move/levels.ts";
import { Walker } from "./move/walker.ts";
import { inRing, Walls } from "./move/walls.ts";
import { DESK } from "./paper.ts";
import { Bells } from "./sound.ts";
import { AROUND, build, type Built, lay } from "./tiles.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const load = async (file: string) => (await fetch(import.meta.env.BASE_URL + file)).json();
const rest = AROUND.map((id) => load(`tiles/${id}.json`) as Promise<City>); // all asked for now, built one by one later
const [city, letters]: [City, Record<"italic" | "roman", FontData>] = await Promise.all([load("city.json"), load("letters.json")]);
document.querySelector<HTMLElement>("#lidar")!.hidden = !city.buildings.some((b) => b.src === "lidar");
const roman = new Font(letters.roman), italic = new Font(letters.italic);

const renderer = new WebGLRenderer({ canvas, antialias: true });
const SHARP = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(SHARP);
renderer.shadowMap.enabled = true;
const scene = new Scene();
scene.background = new Color(DESK);

const height = groundHeight(city), levels = new Levels(height);
const [bx, by] = [city.board[2] - city.board[0], city.board[3] - city.board[1]];
const board: City["board"] = [city.board[0] - bx, city.board[1] - 2 * by, city.board[2] + bx, city.board[3] + by];
scene.add(plinth(board, height));
/** The tiles so far. The middle one is there from the start. */
const tiles: Built[] = [], boxes: Box3[] = [], thinned: ReturnType<typeof lay>["less"][] = [];
/** All the streets so far, for the label. */
const all: City = { ...city, board, streets: [] };
/** Sends all of a tile to the graphics card now. Otherwise each part goes when it first shows, and the walk stutters. */
function upload(group: Object3D) {
  const hidden: Object3D[] = [], culled: Object3D[] = [], others = scene.children.filter((o) => o !== group && o.visible && !("isLight" in o)), due = renderer.shadowMap.needsUpdate;
  group.traverse((o) => { if (!o.visible) hidden.push(o); if (o.frustumCulled) culled.push(o); });
  for (const o of hidden) o.visible = true;
  for (const o of culled) o.frustumCulled = false;
  for (const o of others) o.visible = false;
  renderer.shadowMap.needsUpdate = false;
  const tiny = new WebGLRenderTarget(1, 1);
  renderer.setRenderTarget(tiny);
  renderer.render(scene, new PerspectiveCamera());
  renderer.setRenderTarget(null);
  tiny.dispose();
  renderer.shadowMap.needsUpdate = due;
  for (const o of hidden) o.visible = false;
  for (const o of culled) o.frustumCulled = true;
  for (const o of others) o.visible = true;
}
function add(tile: City) {
  const made = build(tile, height, levels, roman), { group, box, less } = lay(made, height, italic, renderer.capabilities.getMaxAnisotropy());
  tiles.push(made); boxes.push(box); thinned.push(less); all.streets.push(...tile.streets);
  scene.add(group);
  return { made, group, box };
}
const { made: { special, lines }, group: centre } = add(city);

// Low sun from the west, so shadows fall across the streets. Up-facing card in the sun comes out at its own colour.
scene.add(new HemisphereLight("#fffdf8", "#eee6d8", 1.95));
const sun = new DirectionalLight("#fff8ea", 1.75), SUN = new Vector3(-430, 400, 90).normalize();
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.normalBias = 0.35;
// three softens shadow edges with per-pixel noise. From above that hides the steps in the edge; at eye level the noise shows.
const SOFT = 2.5, CRISP = 0.75;
sun.shadow.radius = SOFT;
scene.add(sun, sun.target);
renderer.shadowMap.autoUpdate = false; // nothing moves, so the shadows are drawn again only when the view does
upload(centre);

/** The part of the board that has shadows now: its middle, and how far it reaches. */
const lit = { at: new Vector3(NaN), reach: 0 };
/** One map for the whole board would be coarse up close, so the shadows cover what is in view and follow it. */
function shade(at: Vector3, far: number) {
  const reach = [150, 300, 600, 1400].find((r) => r >= far) ?? 1400;
  if (reach === lit.reach && at.distanceTo(lit.at) < reach * 0.3) return;
  lit.at.copy(at); lit.reach = reach;
  // Move in whole steps of the map, or the edges would crawl.
  const step = (2 * reach) / 4096, turn = new Matrix4().lookAt(SUN, new Vector3(), new Vector3(0, 1, 0)), p = at.clone().applyMatrix4(turn.clone().invert());
  p.set(Math.round(p.x / step) * step, Math.round(p.y / step) * step, p.z).applyMatrix4(turn);
  sun.target.position.copy(p);
  sun.position.copy(p).addScaledVector(SUN, 1600);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 3400 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.2 * Math.max(0.45, reach / 420);
  renderer.shadowMap.needsUpdate = true;
}

const camera = new PerspectiveCamera(32, 1, 1, 9000);
const controls = new MapControls(camera, canvas);
controls.target.set((board[0] + board[2]) / 2, 0, -(board[1] + board[3]) / 2);
controls.enableDamping = true;
controls.maxPolarAngle = 1.45;
controls.minDistance = 40;
controls.maxDistance = 4500;

const bells = new Bells(special.flatMap((l) => l.chime ?? []));
// While developing, ?time=14:59:30 starts the clocks at that time.
const start = import.meta.env.DEV ? new URLSearchParams(location.search).get("time") : null;
const skew = start ? new Date(`${new Date().toDateString()} ${start}`).getTime() - Date.now() || 0 : 0;
const clock = () => Date.now() + skew;

// A large window can be too much to draw at full sharpness while walking. Then the picture gets a little coarser, until the walker stands still.
let coarse = 1, slow = 0, before = 0;
function pace(now: number, busy: boolean) {
  const took = now - before;
  before = now;
  if (busy && took < 200) slow = Math.max(0, slow + (took > 21 ? 1 : -0.25)); // long gaps are pauses, not slow frames
  if (slow >= 20 && coarse > 0.6) { coarse -= 0.15; slow = 0; }
  const ratio = busy ? SHARP * coarse : SHARP;
  if (Math.abs(renderer.getPixelRatio() - ratio) > 0.01) renderer.setPixelRatio(ratio);
}

// Draws only when something changed.
let asked = false;
function ask() {
  if (asked) return;
  asked = true;
  requestAnimationFrame((now) => {
    asked = false;
    if (walker.mode === "off") {
      controls.update(); // fires "change", and so asks again, while damping settles
      // Nothing is nearer than the closest tile, so move the near plane out. Depth precision depends on it.
      const n = Math.max(1, Math.min(camera.position.y + 8, ...boxes.map((b) => b.distanceToPoint(camera.position))) * 0.9);
      if (Math.abs(n - camera.near) > camera.near * 0.05) clipPlanes(n, 9000);
      shade(controls.target, controls.getDistance() * 0.75);
    }
    else {
      const busy = walker.step(now);
      if (walker.mode === "flying") {
        const n = Math.max(0.25, Math.min(camera.position.y + 8, ...boxes.map((b) => b.distanceToPoint(camera.position))) * 0.9);
        if (Math.abs(n - camera.near) > camera.near * 0.05) clipPlanes(n, 9000);
      } else if (camera.near !== 0.25 || camera.far !== 2600) clipPlanes(0.25, 2600);
      pace(now, busy && walker.mode === "walking");
      if (busy) ask();
    }
    if (walker.mode !== "off") shade(camera.position, 150);
    if (walker.mode === "walking") place.textContent = rooms.find((r) => camera.position.y > (r.above ?? -Infinity) && camera.position.y < (r.below ?? Infinity) && inRing(camera.position.x, -camera.position.z, r.poly))?.name ?? walker.street;
    const time = new Date(clock());
    let moving = false;
    for (const t of tiles) moving = t.update(camera, time) || moving;
    for (const t of thinned) t.update(camera, renderer.domElement.height);
    renderer.render(scene, camera);
    bells.hear(camera, time);
    if (moving) ask();
  });
}
controls.addEventListener("change", ask);

const go = document.querySelector<HTMLButtonElement>("#go")!;
const place = document.querySelector<HTMLElement>("#place")!;
const walls = new Walls(city, special.flatMap((l) => l.solids), lines, levels);
const walker = new Walker(camera, canvas, all, walls, levels.at, ask);
const rooms = special.flatMap((l) => l.rooms ?? []);
const home = { pos: new Vector3(), target: new Vector3() };

function down(x: number, y: number) {
  home.pos.copy(camera.position);
  home.target.copy(controls.target);
  if (!walker.drop([x, y], ask)) return;
  coarse = 1; slow = 0;
  grab();
  bells.wake();
  controls.enabled = false;
  sun.shadow.radius = CRISP;
  go.textContent = "Back to model (Esc)";
  go.title = "";
  document.body.classList.add("walking");
}
function up() {
  if (walker.mode === "off" || !document.body.classList.contains("walking")) return;
  place.textContent = "";
  document.body.classList.remove("walking");
  document.exitPointerLock();
  walker.leave(home.pos, home.target, 32, () => {
    controls.enabled = true;
    sun.shadow.radius = SOFT;
    go.textContent = "Walk";
    go.title = walkHelp;
    ask();
  });
}
function clipPlanes(near: number, far: number) {
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
}
const walkHelp = go.title;
go.addEventListener("click", () => {
  go.blur(); // or the space bar would press it again
  if (walker.mode === "off") down(controls.target.x, -controls.target.z);
  else up();
});
addEventListener("keydown", (e) => { if (e.key === "Escape") up(); });

// While walking the mouse looks around by itself. If the browser refuses, the walker follows the plain cursor.
function grab() {
  Promise.resolve(canvas.requestPointerLock()).catch(() => {});
}
canvas.addEventListener("pointerdown", () => { if (walker.mode === "walking" && !document.pointerLockElement) grab(); });
document.addEventListener("pointerlockchange", () => {
  // The browser takes the first Esc to free the pointer, so treat that as Esc. Losing the window is different.
  if (!document.pointerLockElement && document.hasFocus()) up();
});

// A click drops you in. A drag moves the model.
let press: { x: number; y: number } | undefined;
canvas.addEventListener("pointerdown", (e) => { press = e.button === 0 && walker.mode === "off" ? { x: e.clientX, y: e.clientY } : undefined; });
canvas.addEventListener("pointerup", (e) => {
  if (!press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) return;
  const ray = new Raycaster();
  ray.setFromCamera(new Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  const targets = tiles.flatMap((t, i) => (ray.ray.intersectsBox(boxes[i]) ? t.solid : []));
  const p = ray.intersectObjects(targets).find((h) => "isMesh" in h.object)?.point;
  const [x0, y0, x1, y1] = walls.board;
  if (p && p.x > x0 && p.x < x1 && -p.z > y0 && -p.z < y1) down(p.x, -p.z);
});

function fit() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  ask();
}
addEventListener("resize", fit);
// The clocks keep time: draw again as each minute starts.
(function tick() {
  ask();
  setTimeout(tick, 60_020 - (clock() % 60_000));
})();
fit();
// Start far enough back to see the whole board, whatever the window shape.
camera.position.set(-0.32, 0.66, 0.68).normalize().multiplyScalar(3100 / Math.min(1, camera.aspect * 0.8)).add(controls.target);
ask();

// The other tiles, one at a time, with a frame between them so that the page stays awake.
for (const next of rest) {
  const tile = await next;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  const { made, group, box } = add(tile);
  upload(group);
  walls.put(tile, made.special.flatMap((l) => l.solids), made.lines);
  rooms.push(...made.special.flatMap((l) => l.rooms ?? []));
  bells.add(made.special.flatMap((l) => l.chime ?? []));
  // Only redraw shadows if the new tile actually overlaps the current shadow area.
  if (box.min.x <= lit.at.x + lit.reach && box.max.x >= lit.at.x - lit.reach && box.min.z <= lit.at.z + lit.reach && box.max.z >= lit.at.z - lit.reach) lit.reach = 0;
  ask();
}
if (import.meta.env.DEV) Object.assign(window, { view: { renderer, scene, camera, controls, ask, walker, down, tiles, sun } });

import { Box3, Color, DirectionalLight, HemisphereLight, type Object3D, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { Font, type FontData } from "three/addons/loaders/FontLoader.js";
import { arcades, buildings } from "./city/buildings.ts";
import { cover, fronts } from "./city/fronts.ts";
import { ground, groundHeight } from "./city/ground.ts";
import { names } from "./city/names.ts";
import { Plots } from "./city/plots.ts";
import { trees } from "./city/trees.ts";
import type { City } from "./city/types.ts";
import { FLOORED, landmarks } from "./landmarks/index.ts";
import { Walker } from "./move/walker.ts";
import { Levels } from "./move/levels.ts";
import { slice } from "./move/slice.ts";
import { inRing, Walls } from "./move/walls.ts";
import { DESK } from "./paper.ts";
import { Bells } from "./sound.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const load = async (file: string) => (await fetch(import.meta.env.BASE_URL + file)).json();
const [city, letters]: [City, Record<"italic" | "roman", FontData>] = await Promise.all([load("city.json"), load("letters.json")]);
document.querySelector<HTMLElement>("#lidar")!.hidden = !city.buildings.some((b) => b.src === "lidar");

const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new Scene();
scene.background = new Color(DESK);

const height = groundHeight(city);
const special = landmarks(city, height, new Font(letters.roman)); // before the plain buildings: it takes some out
const models = special.map((l) => l.group);
const pits = special.flatMap((l) => l.pits ?? []), levels = new Levels(height, special.flatMap((l) => l.floors), pits);
// One set of cuts through the landmarks serves twice: to stop the walker, and to keep plain windows from behind them.
const ABOVE = [6, 10, 14], cuts = slice(models, levels, [0.5, 1, ...ABOVE, 1.65]);
const street = fronts(new Plots(city, height, FLOORED), height, cover([1, ...ABOVE].map((up, i) => ({ up, lines: cuts[i + 1] }))), new Font(letters.roman));
const solid: Object3D[] = [...models, street.group, ground(city, height, renderer.capabilities.getMaxAnisotropy(), pits), buildings(city, height)];
scene.add(...solid, names(city, new Font(letters.italic), height, FLOORED), arcades(city, height), trees(city, height));

// Low sun from the west, so shadows fall across the streets. Up-facing card in the sun comes out at its own colour.
scene.add(new HemisphereLight("#fffdf8", "#eee6d8", 1.95));
const sun = new DirectionalLight("#fff8ea", 1.75);
sun.position.set(-430, 400, 90);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1300 });
sun.shadow.normalBias = 0.35;
// three softens shadow edges with per-pixel noise. From above that hides the steps in the edge; at eye level the noise shows.
const SOFT = 2.5, CRISP = 0.75;
sun.shadow.radius = SOFT;
scene.add(sun);
renderer.shadowMap.autoUpdate = false; // nothing moves, so one shadow render is enough
renderer.shadowMap.needsUpdate = true;

const roofs = new Box3().setFromObject(scene).max.y;
const camera = new PerspectiveCamera(32, 1, 1, 4000);
const controls = new MapControls(camera, canvas);
controls.target.set(0, 0, 10);
controls.enableDamping = true;
controls.maxPolarAngle = 1.45;
controls.minDistance = 40;
controls.maxDistance = 2400;

const bells = new Bells(special.flatMap((l) => l.chime ?? []));
// While developing, ?time=14:59:30 starts the clocks at that time.
const start = import.meta.env.DEV ? new URLSearchParams(location.search).get("time") : null;
const skew = start ? new Date(`${new Date().toDateString()} ${start}`).getTime() - Date.now() || 0 : 0;
const clock = () => Date.now() + skew;

// Draws only when something changed.
let asked = false;
function ask() {
  if (asked) return;
  asked = true;
  requestAnimationFrame((now) => {
    asked = false;
    if (walker.mode === "off") {
      controls.update(); // fires "change", and so asks again, while damping settles
      // Nothing is nearer than the tallest roof below, so move the near plane out. Depth precision depends on it.
      const n = Math.max(1, (camera.position.y - roofs) * 0.9);
      if (Math.abs(n - camera.near) > camera.near * 0.05) near(n);
    }
    else if (walker.step(now)) ask();
    if (walker.mode === "walking") place.textContent = rooms.find((r) => inRing(camera.position.x, -camera.position.z, r.poly))?.name ?? walker.street;
    const time = new Date(clock());
    let moving = false;
    street.update(camera, time);
    for (const l of special) moving = l.update(camera, time) || moving;
    renderer.render(scene, camera);
    bells.hear(camera, time);
    if (moving) ask();
  });
}
controls.addEventListener("change", ask);

const go = document.querySelector<HTMLButtonElement>("#go")!;
const place = document.querySelector<HTMLElement>("#place")!;
const walker = new Walker(camera, canvas, city, new Walls(city, special.flatMap((l) => l.solids), [cuts[0], cuts[1], cuts[5], ...special.map((l) => l.rails ?? [])].flat(), levels), levels.at, ask);
const rooms = special.flatMap((l) => l.rooms ?? []);
const home = { pos: new Vector3(), target: new Vector3() };

function down(x: number, y: number) {
  home.pos.copy(camera.position);
  home.target.copy(controls.target);
  if (!walker.drop([x, y], ask)) return;
  grab();
  bells.wake();
  controls.enabled = false;
  near(0.2);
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
function near(d: number) {
  camera.near = d;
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
  const p = ray.intersectObjects(solid).find((h) => "isMesh" in h.object)?.point;
  const [x0, y0, x1, y1] = city.board;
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
camera.position.set(-0.32, 0.66, 0.68).normalize().multiplyScalar(980 / Math.min(1, camera.aspect * 0.8)).add(controls.target);
ask();
if (import.meta.env.DEV) Object.assign(window, { view: { renderer, scene, camera, controls, ask, walker, down } });

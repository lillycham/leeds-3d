import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { arcades, buildings } from "./city/buildings.ts";
import { ground, groundHeight } from "./city/ground.ts";
import { trees } from "./city/trees.ts";
import type { City } from "./city/types.ts";
import { DESK } from "./paper.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const city: City = await (await fetch(`${import.meta.env.BASE_URL}city.json`)).json();
document.querySelector<HTMLElement>("#lidar")!.hidden = !city.buildings.some((b) => b.src === "lidar");

const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new Scene();
scene.background = new Color(DESK);

const height = groundHeight(city);
scene.add(ground(city, height, renderer.capabilities.getMaxAnisotropy()), buildings(city, height), arcades(city, height), trees(city, height));

// Low sun from the west, so shadows fall across the streets. Up-facing card in the sun comes out at its own colour.
scene.add(new HemisphereLight("#fffdf8", "#eee6d8", 1.95));
const sun = new DirectionalLight("#fff8ea", 1.75);
sun.position.set(-430, 400, 90);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1300 });
sun.shadow.normalBias = 0.35;
sun.shadow.radius = 3;
scene.add(sun);
renderer.shadowMap.autoUpdate = false; // nothing moves, so one shadow render is enough
renderer.shadowMap.needsUpdate = true;

const camera = new PerspectiveCamera(32, 1, 1, 4000);
const controls = new MapControls(camera, canvas);
controls.target.set(0, 0, 10);
controls.enableDamping = true;
controls.maxPolarAngle = 1.45;
controls.minDistance = 40;
controls.maxDistance = 2400;

// Draws only when something changed.
let asked = false;
function ask() {
  if (asked) return;
  asked = true;
  requestAnimationFrame(() => {
    asked = false;
    controls.update(); // fires "change", and so asks again, while damping settles
    renderer.render(scene, camera);
  });
}
controls.addEventListener("change", ask);

function fit() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  ask();
}
addEventListener("resize", fit);
fit();
// Start far enough back to see the whole board, whatever the window shape.
camera.position.set(-0.32, 0.66, 0.68).normalize().multiplyScalar(980 / Math.min(1, camera.aspect * 0.8)).add(controls.target);
ask();
if (import.meta.env.DEV) Object.assign(window, { view: { renderer, scene, camera, controls, ask } });

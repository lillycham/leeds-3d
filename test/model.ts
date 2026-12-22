import { readFileSync } from "node:fs";
import { Font } from "three/addons/loaders/FontLoader.js";
import { buildings } from "../src/city/buildings.ts";
import { cover, fronts } from "../src/city/fronts.ts";
import { groundHeight } from "../src/city/ground.ts";
import { Plots } from "../src/city/plots.ts";
import type { City } from "../src/city/types.ts";
import { FLOORED, landmarks } from "../src/landmarks/index.ts";
import { slice } from "../src/move/slice.ts";
import { inRing, Walls } from "../src/move/walls.ts";

/** The whole model, put together the way the page does it. */
export function model() {
  const city: City = JSON.parse(readFileSync("public/city.json", "utf8")), height = groundHeight(city);
  const roman = new Font(JSON.parse(readFileSync("public/letters.json", "utf8")).roman);
  const made = landmarks(city, height, roman), models = made.map((l) => l.group), floors = made.flatMap((l) => l.floors);
  const standing = (x: number, y: number) => floors.reduce((z, f) => (f.z > z && inRing(x, y, f.poly[0]) ? f.z : z), height(x, y));
  const cuts = slice(models, standing, [0.5, 1, 6, 10, 14, 1.65]);
  const plots = new Plots(city, height, FLOORED);
  const street = fronts(plots, height, cover([1, 6, 10, 14].map((up, i) => ({ up, lines: cuts[i + 1] }))), roman);
  const walls = new Walls(city, made.flatMap((l) => l.solids), [cuts[0], cuts[1], cuts[5]].flat());
  return { city, height, made, models, standing, plots, stands: made.flatMap((l) => l.stands ?? []), street: street.group, plain: buildings(city, height), walls };
}

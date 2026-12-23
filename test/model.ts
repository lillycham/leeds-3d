import { readFileSync } from "node:fs";
import { Font } from "three/addons/loaders/FontLoader.js";
import { groundHeight } from "../src/city/ground.ts";
import type { City } from "../src/city/types.ts";
import { Levels } from "../src/move/levels.ts";
import { Walls } from "../src/move/walls.ts";
import { build } from "../src/tiles.ts";

const read = (file: string) => JSON.parse(readFileSync(`public/${file}.json`, "utf8"));

/** One tile, put together the way the page does it. */
export function model(id = "c") {
  const middle: City = read("city"), height = groundHeight(middle), city: City = id === "c" ? middle : read(`tiles/${id}`), levels = new Levels(height);
  const { special: made, plain, street, air, plots, lines } = build(city, height, levels, new Font(read("letters").roman));
  return { city, height, made, models: made.map((l) => l.group), levels, standing: levels.at, plots, stands: made.flatMap((l) => l.stands ?? []), street, plain, air, walls: new Walls(city, made.flatMap((l) => l.solids), lines, levels) };
}

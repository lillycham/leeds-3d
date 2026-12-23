// Puts a tile together: its landmarks, its plain buildings and its piece of the ground.
import { Box3, Group, type Material, type Mesh, type Object3D, type PerspectiveCamera } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { bridges } from "./city/bridges.ts";
import { arcades, buildings } from "./city/buildings.ts";
import { cover, fronts } from "./city/fronts.ts";
import { ground, type Height } from "./city/ground.ts";
import { names } from "./city/names.ts";
import { Plots } from "./city/plots.ts";
import { trees } from "./city/trees.ts";
import type { City } from "./city/types.ts";
import { FLOORED, type Landmark, landmarks } from "./landmarks/index.ts";
import type { Levels } from "./move/levels.ts";
import { type Cut, slice } from "./move/slice.ts";
import { ink, paper } from "./paper.ts";
import { thin } from "./thin.ts";

/** The other tiles, nearest to the middle first. */
export const AROUND = ["n", "s", "e", "w", "ne", "nw", "se", "sw", "ss", "sse", "ssw"];
/** Heights at which plain windows look for a landmark in front of them. */
const ABOVE = [6, 10, 14];

export type Built = {
  city: City;
  special: Landmark[];
  /** Everything that a click can land on. */
  solid: Object3D[];
  /** What stops a walker. */
  lines: Cut[];
  plots: Plots; plain: Group; street: Group; air: Group;
  update(camera: PerspectiveCamera, now: Date): boolean;
};

/** Builds all of a tile but its ground and its names, which need a page to draw on. Adds its floors to `levels`. */
export function build(city: City, height: Height, levels: Levels, roman: Font): Built {
  const special = landmarks(city, height, roman), models = special.map((l) => l.group), air = bridges(city, height); // landmarks first: they take buildings out
  levels.put([...special.flatMap((l) => l.floors), ...air.floors], special.flatMap((l) => l.pits ?? []));
  // One set of cuts through the landmarks serves twice: to stop the walker, and to keep plain windows from behind them.
  const cuts = slice(models, levels, [0.5, 1, ...ABOVE, 1.65]), plots = new Plots(city, height, FLOORED);
  const street = fronts(plots, height, cover([1, ...ABOVE].map((up, i) => ({ up, lines: cuts[i + 1] }))), roman), plain = buildings(city, height, plots.walls);
  return {
    city, special, plots, plain, street: street.group, air: air.group,
    solid: [...models, street.group, plain, air.group],
    lines: [cuts[0], cuts[1], cuts[5], air.rails, ...special.map((l) => l.rails ?? [])].flat(),
    update(camera, now) {
      street.update(camera, now);
      let moving = false;
      for (const l of special) moving = l.update(camera, now) || moving;
      return moving;
    },
  };
}

/** The tile with its ground and names, ready for the scene, and the box that holds it. */
export function lay(tile: Built, height: Height, italic: Font, anisotropy: number) {
  const { city } = tile, base = ground(city, height, anisotropy, tile.special.flatMap((l) => l.pits ?? []));
  const words = names(city, italic, height, FLOORED, tile.special.flatMap((l) => l.rooms ?? []).map((r) => r.poly)), text = words.children[0] as Mesh | undefined;
  const less = thin([...tile.solid, words], [paper, ink, ...(text ? [text.material as Material] : [])]);
  tile.solid.push(base, less.group);
  const group = new Group().add(...tile.solid, arcades(city, height), trees(city, height));
  return { group, box: new Box3().setFromObject(group), less };
}

import type { Group, PerspectiveCamera } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, City, Poly } from "../city/types.ts";
import { cornExchange } from "./corn.ts";
import { market } from "./market.ts";

export type Landmark = {
  group: Group;
  /** What stops a walker. */
  solids: Poly[];
  /** Raised places a walker can stand. */
  floors: { poly: Poly; z: number }[];
  update(camera: PerspectiveCamera, now: Date): void;
};

const MODELS: Record<string, (b: Building, height: Height, roman: Font) => Landmark> = {
  "Corn Exchange": cornExchange,
  "1904 Hall": market,
};

/** Takes the buildings we have a proper model for out of the city, and returns those models. */
export function landmarks(city: City, height: Height, roman: Font): Landmark[] {
  const made: Landmark[] = [];
  city.buildings = city.buildings.filter((b) => {
    const model = MODELS[b.name ?? ""];
    if (model) made.push(model(b, height, roman));
    return !model;
  });
  return made;
}

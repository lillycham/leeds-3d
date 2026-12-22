import type { Group, PerspectiveCamera } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, City, Poly } from "../city/types.ts";
import { central } from "./central.ts";
import { church } from "./church.ts";
import { cornExchange } from "./corn.ts";
import { johnLewis, victoriaGate } from "./gate.ts";
import { market } from "./market.ts";
import { ARCADES as GLAZED, quarter } from "./quarter.ts";
import { queens } from "./queens.ts";
import { thornton } from "./thornton.ts";
import { trinity } from "./trinity.ts";

export type Landmark = {
  group: Group;
  /** What stops a walker. */
  solids: Poly[];
  /** Raised places a walker can stand. */
  floors: { poly: Poly; z: number }[];
  /** Called before each frame. True asks for another frame, because something is moving. */
  update(camera: PerspectiveCamera, now: Date): boolean | void;
};

/** Arcades with a floor of their own, which a painted name would spoil. */
export const FLOORED = [...GLAZED, "Thornton's Arcade", "Queens Arcade", "Central Arcade"];

const MODELS: Record<string, (b: Building, height: Height, roman: Font) => Landmark> = {
  "Corn Exchange": cornExchange,
  "1904 Hall": market,
  "Holy Trinity Church": church,
  "John Lewis": johnLewis,
  "Victoria Gate": victoriaGate,
};

/** Takes the buildings and arcade roofs we have a proper model for out of the city, and returns those models. */
export function landmarks(city: City, height: Height, roman: Font): Landmark[] {
  const made: Landmark[] = [];
  city.buildings = city.buildings.filter((b) => {
    const model = MODELS[b.name ?? ""];
    if (model) made.push(model(b, height, roman));
    return !model;
  });
  made.push(quarter(city, height, roman), thornton(city, height, roman), queens(height, roman), central(height, roman), trinity(height));
  city.arcades = city.arcades.filter((a) => !FLOORED.includes(a.name));
  return made;
}

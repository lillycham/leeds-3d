import type { Group, PerspectiveCamera } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import { cathedral } from "./cathedral.ts";
import { central } from "./central.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import type { Way } from "./hall1904.ts";
import type { Chime } from "../sound.ts";
import type { Slot } from "./stalls.ts";
import type { Sign } from "./signs.ts";
import { church } from "./church.ts";
import { civicHall } from "./civichall.ts";
import { cornExchange } from "./corn.ts";
import { johnLewis, victoriaGate } from "./gate.ts";
import { gallery } from "./gallery.ts";
import { BACK, halls } from "./halls.ts";
import { library } from "./library.ts";
import { market } from "./market.ts";
import { museum } from "./museum.ts";
import { ARCADES as GLAZED, quarter } from "./quarter.ts";
import { queens } from "./queens.ts";
import { square } from "./square.ts";
import { thornton } from "./thornton.ts";
import { townHall } from "./townhall.ts";
import { trinity } from "./trinity.ts";
import { viaduct } from "./viaduct.ts";

export type Landmark = {
  group: Group;
  /** Named rooms, for the label while walking. */
  rooms?: { name: string; poly: Pt[] }[];
  /** Market stalls and the shop that each one was given. */
  stands?: Slot[];
  /** Places for shop names, and the shops that took them. */
  signs?: Sign[];
  /** Doors that lead in from the street. */
  ways?: Way[];
  /** What stops a walker. */
  solids: Poly[];
  /** Raised places a walker can stand. */
  floors: Floor[];
  /** Holes in the ground, with floors in them. */
  pits?: Pt[][];
  /** Railings and the like, which are too thin to be found by cutting the model. */
  rails?: Cut[];
  /** Bells that ring by the clock. */
  chime?: Chime;
  /** Called before each frame. True asks for another frame, because something is moving. */
  update(camera: PerspectiveCamera, now: Date): boolean | void;
};

/** Arcades with a floor of their own, which a painted name would spoil. */
export const FLOORED = [...GLAZED, "Thornton's Arcade", "Queens Arcade", "Central Arcade"];

const MODELS: Record<string, (b: Building, height: Height, roman: Font, city: City) => Landmark> = {
  "Corn Exchange": cornExchange,
  "1904 Hall": market,
  "Holy Trinity Church": church,
  "John Lewis": johnLewis,
  "Victoria Gate": victoriaGate,
};

type Maker = (city: City, height: Height, roman: Font) => Landmark;
/** Models that are not one building on the map, by tile. */
const MORE: Record<string, Maker[]> = {
  c: [quarter, thornton, queens, central, (_, height) => trinity(height), viaduct],
  nw: [townHall, library, gallery, civicHall, square, museum, cathedral],
};

/** Takes the buildings and arcade roofs we have a proper model for out of the city, and returns those models. */
export function landmarks(city: City, height: Height, roman: Font): Landmark[] {
  const made: Landmark[] = [];
  city.buildings = city.buildings.filter((b) => {
    const model = MODELS[b.name ?? ""];
    if (model) made.push(model(b, height, roman, city));
    return !model;
  });
  const back = city.buildings.filter((b) => BACK.includes(b.name ?? ""));
  city.buildings = city.buildings.filter((b) => !back.includes(b));
  if (back.length) made.push(halls(back, city, height, roman));
  for (const make of MORE[city.id] ?? []) made.push(make(city, height, roman));
  // A shop with its name on a landmark does not need another front.
  const named = new Set(made.flatMap((l) => l.signs ?? []).map((s) => s.shop));
  city.shops = city.shops.filter((s) => !named.has(s));
  city.arcades = city.arcades.filter((a) => !FLOORED.includes(a.name));
  return made;
}

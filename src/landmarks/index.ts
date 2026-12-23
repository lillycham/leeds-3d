import type { Group, PerspectiveCamera } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import type { Height } from "../city/ground.ts";
import type { Building, City, Poly, Pt } from "../city/types.ts";
import { central } from "./central.ts";
import type { Floor } from "../move/levels.ts";
import type { Cut } from "../move/slice.ts";
import type { Way } from "./hall1904.ts";
import type { Chime } from "../sound.ts";
import type { Slot } from "./stalls.ts";
import type { Sign } from "./signs.ts";
import { church } from "./church.ts";
import { citySquare } from "./citysquare.ts";
import { concourse } from "./concourse.ts";
import { cornExchange } from "./corn.ts";
import { johnLewis, victoriaGate } from "./gate.ts";
import { gateway, platformTower } from "./gateway.ts";
import { BACK, halls } from "./halls.ts";
import { majestic } from "./majestic.ts";
import { market } from "./market.ts";
import { millHill } from "./millhill.ts";
import { platforms } from "./platforms.ts";
import { postOffice } from "./postoffice.ts";
import { ARCADES as GLAZED, quarter } from "./quarter.ts";
import { queens } from "./queens.ts";
import { queensHotel } from "./queenshotel.ts";
import { southEntrance } from "./southentrance.ts";
import { thornton } from "./thornton.ts";
import { cathedral } from "./cathedral.ts";
import { civicHall } from "./civichall.ts";
import { gallery } from "./gallery.ts";
import { library } from "./library.ts";
import { museum } from "./museum.ts";
import { square } from "./square.ts";
import { townHall } from "./townhall.ts";
import { armouries } from "./armouries.ts";
import { bridgeHouse } from "./bridgehouse.ts";
import { calls } from "./calls.ts";
import { minster, porchGone } from "./minster.ts";
import { river } from "./river.ts";
import { riverBridges } from "./riverbridges.ts";
import { trinity } from "./trinity.ts";
import { vaults } from "./vaults.ts";
import { merrion } from "./merrion.ts";
import { clayton } from "./clayton.ts";
import { velocity } from "./velocity.ts";
import { wharfChambers } from "./wharf.ts";
import { viaduct } from "./viaduct.ts";
import { grand } from "./grand.ts";
import { varieties } from "./varieties.ts";
import { belgrave } from "./belgrave.ts";
import { arena } from "./arena.ts";
import { stJohns } from "./stjohns.ts";
import { ballet } from "./ballet.ts";
import { busStation } from "./busstation.ts";
import { playhouse } from "./playhouse.ts";
import { quarryHouse } from "./quarryhouse.ts";
import { soyo } from "./soyo.ts";
import { stPeters } from "./stpeters.ts";

/** Where one room is over another, `above` or `below` says at which height the name changes. */
export type Room = { name: string; poly: Pt[]; above?: number; below?: number };
export type Landmark = {
  group: Group;
  /** Named rooms, for the label while walking. */
  rooms?: Room[];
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
  "Leeds Railway Station": concourse,
  "Platform": platformTower,
  "The Queens Hotel": queensHotel,
  "Channel 4": majestic,
  "Mill Hill Unitarian Chapel": millHill,
  "Wharf Chambers Co-operative Club": wharfChambers,
  "Belgrave Music Hall and Canteen": belgrave,
};

type Maker = (city: City, height: Height, roman: Font) => Landmark;
/** Models that are not one building on the map, by tile. */
const MORE: Record<string, Maker[]> = {
  c: [quarter, thornton, queens, central, (_, height) => trinity(height), varieties, viaduct],
  w: [gateway, citySquare, postOffice],
  ssw: [velocity, clayton],
  sw: [river, platforms, vaults, southEntrance],
  nw: [townHall, library, gallery, civicHall, square, museum, cathedral],
  e: [minster, playhouse, quarryHouse, stPeters, ballet, busStation, soyo],
  n: [grand, stJohns, arena, merrion],
  s: [river, calls, riverBridges(["Leeds Bridge", "Centenary Bridge"]), bridgeHouse],
  se: [porchGone, river, riverBridges(["Crown Point Bridge"]), armouries],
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

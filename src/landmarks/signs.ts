// Shop names on the landmark buildings. Each model says where a name can go, and the shops on the map take the closest places.
import { Color, Mesh } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { Letters } from "../city/letters.ts";
import { distance } from "../city/line.ts";
import { Sheet } from "../city/mesh.ts";
import type { City, Poly, Pt, Shop } from "../city/types.ts";
import { inRing } from "../move/walls.ts";
import { paper } from "../paper.ts";
import { at, face, type Frame, oblong } from "./kit.ts";

/** A place for a name: `room` is how wide it can be, `z` its middle, `d` how far it stands out. */
export type Place = { f: Frame; room: number; size: number; z: number; d: number; color: Color; /** A board behind the name, as high as this. */ board?: { h: number; color: Color }; /** How far a curved front bulges, at a distance s along it. */ bow?: (s: number) => number; /** Worked out from the map if it is not given. */ street?: string; /** The name to put here, where a better list than the map is known. An empty one keeps the place free. */ name?: string };
export type Sign = Place & { at: Pt; shop?: Shop };

/** Gilt that still shows in the shade of a balcony. */
export const GILT = new Color("#ecca83");
const DARK = new Color("#4a4036"), LIGHT = new Color("#f7f1e1");
/** Letters that can be read on a colour. */
export const on = (c: Color) => (c.getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? DARK : LIGHT);

export class Signs {
  all: Sign[] = [];
  private city: City;
  private font: Font;
  private home: Poly[];
  private reach: number;
  private streets: boolean;
  /** A shop with its pin inside `home` can come from `reach` metres away. `streets` keeps shops on the street that they belong to. */
  constructor(city: City, font: Font, home: Poly[] = [], reach = 10, streets = true) { this.city = city; this.font = font; this.home = home; this.reach = reach; this.streets = streets; }

  add(p: Place) {
    const spot = (d: number) => at(p.f, 0, 0, d).slice(0, 2) as Pt, out = spot(2);
    let street = p.street, best = 9;
    if (this.streets && !street) for (const s of this.city.streets) { if (!s.name) continue; const d = distance(out, s.line) - s.w / 2; if (d < best) { best = d; street = s.name; } }
    this.all.push({ ...p, at: spot(-3), street });
  }

  /** Gives out the places and cuts the names. */
  mesh(): Mesh {
    const far = (sign: Sign, shop?: Shop) => (shop ? Math.hypot(sign.at[0] - shop.at[0], sign.at[1] - shop.at[1]) : 0);
    const done = new Set<Shop>(), plain = (n: string) => n.toLowerCase().replace(/[^a-z0-9]/g, "");
    // Places with a name of their own take the shop of that name from the map, if it is near.
    for (const sign of this.all) if (sign.name) {
      const same = this.city.shops.filter((s) => plain(s.name) === plain(sign.name!) && far(sign, s) < 60).sort((a, b) => far(sign, a) - far(sign, b))[0];
      sign.shop = same ?? { name: sign.name, at: sign.at, kind: "shop" }; done.add(sign.shop);
    }
    const open = this.all.filter((s) => s.name === undefined), pairs = this.city.shops.filter((s) => !s.stall && !s.area && !done.has(s)).flatMap((shop) => {
      const reach = this.home.some((p) => inRing(...shop.at, p[0])) ? this.reach : 8;
      return open.map((sign) => ({ shop, sign, d: far(sign, shop) })).filter(({ sign, d }) => d < reach && (!this.streets || !shop.street || shop.street === sign.street));
    }).sort((p, q) => p.d - q.d);
    for (const { shop, sign, d } of pairs) {
      if (done.has(shop) || sign.shop) continue;
      done.add(shop);
      // The map has some shops twice.
      if (!this.all.some((o) => o.shop?.name === shop.name && Math.hypot(o.shop.at[0] - shop.at[0], o.shop.at[1] - shop.at[1]) < 3)) sign.shop = shop;
    }
    // The last shops in a full row are left with whatever is free. Swaps put the row back in order.
    for (let again = true; again; ) {
      again = false;
      for (const p of open) for (const q of open) {
        if (!p.shop || p.street !== q.street || far(p, q.shop) ** 2 + far(q, p.shop) ** 2 > far(p, p.shop) ** 2 + far(q, q.shop) ** 2 - 0.01) continue;
        [p.shop, q.shop] = [q.shop, p.shop];
        again = true;
      }
    }
    const sheet = new Sheet(), letters = new Letters(this.font);
    for (const s of this.all) {
      if (!s.shop) continue;
      if (s.board) face(sheet, s.f, oblong(-s.room / 2, s.z - s.board.h / 2, s.room / 2, s.z + s.board.h / 2), [], s.d - 0.012, s.board.color);
      letters.write(sheet, s.f, s.name || s.shop.name, s.room - (s.board ? 0.2 : 0), s.size, s.z, s.d, s.color, s.bow);
    }
    const mesh = new Mesh(sheet.mesh(), paper);
    mesh.receiveShadow = true;
    return mesh;
  }
}

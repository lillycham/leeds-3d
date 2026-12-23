import { Color } from "three";
import type { Font } from "three/addons/loaders/FontLoader.js";
import { at, face, type Frame, type P2 } from "../landmarks/kit.ts";
import { Sheet } from "./mesh.ts";

const ANY = new Color(); // the shapes are kept without a colour
type Glyph = { tris: P2[]; wide: number };
const CACHE = new WeakMap<Font, Map<string, Glyph>>();

/** Words cut from card. Each letter is worked out once per font, since the same few come up thousands of times. */
export class Letters {
  private made: Map<string, Glyph>;
  private font: Font;
  constructor(font: Font) {
    this.font = font;
    let c = CACHE.get(font);
    if (!c) CACHE.set(font, (c = new Map()));
    this.made = c;
  }

  private glyph(ch: string) {
    let g = this.made.get(ch);
    if (g) return g;
    const flat = new Sheet(), tris: P2[] = [], F: Frame = { o: [0, 0], t: [1, 0], n: [0, -1], z: 0 };
    let wide = 0;
    for (const s of ch === " " ? [] : this.font.generateShapes(ch, 1)) {
      const { shape, holes } = s.extractPoints(3), p = (r: { x: number; y: number }[]) => r.map((q): P2 => [q.x, q.y]);
      face(flat, F, p(shape), holes.map(p), 0, ANY);
      wide = Math.max(wide, ...shape.map((q) => q.x));
    }
    for (let i = 0; i < flat.pos.length; i += 3) tris.push([flat.pos[i], flat.pos[i + 1]]);
    this.made.set(ch, (g = { tris, wide: ch === " " ? 0.3 : wide + 0.09 }));
    return g;
  }

  /** Centres a line of words on the wall, no wider than `room`. `bow` bends it round a curved front. */
  write(to: Sheet, f: Frame, text: string, room: number, size: number, z: number, d: number, c: Color, bow = (_: number) => 0) {
    const gs = [...text].map((ch) => this.glyph(ch)), long = gs.reduce((s, g) => s + g.wide, 0), k = Math.min(size, room / long);
    let x = (-long * k) / 2;
    for (const g of gs) {
      const p = g.tris.map(([s, y]) => at(f, x + s * k, z + (y - 0.33) * k, d + bow(x + s * k)));
      for (let i = 0; i < p.length; i += 3) to.tri(p[i], p[i + 1], p[i + 2], c);
      x += g.wide * k;
    }
  }

  /** Bends a line of words over an arch of radius r about the height z. It fills no more than `turn` radians. */
  bend(to: Sheet, f: Frame, text: string, turn: number, size: number, r: number, z: number, d: number, c: Color, gap = 0.12) {
    const gs = [...text].map((ch) => this.glyph(ch)), long = gs.reduce((s, g) => s + g.wide + gap, 0), k = Math.min(size, (turn * r) / long);
    let x = (-long * k) / 2;
    for (const g of gs) {
      const p = g.tris.map(([s, y]) => { const a = (x + s * k) / r, h = r + (y - 0.33) * k; return at(f, h * Math.sin(a), z + h * Math.cos(a), d); });
      for (let i = 0; i < p.length; i += 3) to.tri(p[i], p[i + 1], p[i + 2], c);
      x += (g.wide + gap) * k;
    }
  }
}

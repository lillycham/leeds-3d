import { Color, DoubleSide, LineBasicMaterial, MeshLambertMaterial } from "three";
import type { Building } from "./city/types.ts";

export const DESK = "#e4dccb";
export const CARD = "#faf5e4";
export const INK = "#5b4a38";

const TINT = {
  stone: ["#e4d5b4", "#dccba6", "#e8dcc0"],
  brick: ["#d2ab98", "#c89f8c", "#d8b7a5"],
  render: ["#efe8d8", "#e7dfcc"],
  modern: ["#dfdccd", "#d5d6ca"],
  slate: ["#bdbab0", "#b3b2aa", "#c6c1b4"],
  flat: ["#ece6d6", "#e5decc"],
};
const pick = (xs: string[], t: number) => xs[Math.floor(t * xs.length) % xs.length];

/** Wall and roof card. Uses the mapped material if there is one; otherwise the mix is a guess. */
export function card(b: Building): { wall: string; roof: string } {
  const m = b.material ?? "";
  const kind =
    b.name === "Corn Exchange" || m.includes("stone") ? "stone"
    : m.includes("brick") || /Victoria Quarter|Thornton/.test(b.name ?? "") ? "brick"
    : /John Lewis|Victoria Gate|Car Park|Trinity|Pinnacle/.test(b.name ?? "") || b.use === "parking" ? "modern"
    : b.use === "hut" ? "render"
    : b.seed < 0.42 ? "brick" : b.seed < 0.82 ? "stone" : "render";
  const t = (b.seed * 7.31) % 1;
  return { wall: b.tint ?? pick(TINT[kind], t), roof: pick(b.roof.kind === "pitched" ? TINT.slate : TINT.flat, t) };
}

// The offset pushes faces back a hair so ink lines drawn on their edges stay clean.
const back = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
export const paper = new MeshLambertMaterial({ vertexColors: true, ...back });
/** The same card in a room with its lamps lit, where no sun comes in. */
export const indoors = new MeshLambertMaterial({ vertexColors: true, color: new Color().setScalar(1.45), ...back });
export const glass = new MeshLambertMaterial({ color: "#cfe0d6", transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false });
export const ink = new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.62 });
/** For detail that only shows close up. */
export const fineInk = new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.34 });

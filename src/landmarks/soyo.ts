// The newer buildings of Quarry Hill. Leeds City College, by Ellis Williams Architects, 2019: glass blocks that step up from the theatre to the
// ring road, with upright fins (photographs on tetratech.com and pagepark.co.uk). SOYO, by DLG: New York Square, 2022, two C-shaped towers of
// 16 and 17 storeys (Caddick), and then Mercer West and Madison East, in brown brick with long upright windows (images on dlgarchitects.com).
// The plans come from the map. The lidar gives the heights of the college; it is older than SOYO.
// Guessed: which arm of each SOYO block is the high one, the storeys of the lower arms and of the second pair, and where the brick is pale.
import { Color } from "three";
import type { City, Poly, Pt } from "../city/types.ts";
import { box, line, sheets, type Sheets, take, type Wall } from "./classical.ts";
import type { Landmark } from "./index.ts";
import { face, grow, oblong } from "./kit.ts";
import { ccw, deck, finish, grid, parts, shell } from "./modern.ts";

const col = {
  glass: new Color("#8fa5aa"), dark: new Color("#6b7a80"), fin: new Color("#a08d6c"), slabs: new Color("#777f81"), brown: new Color("#b48c7a"), deep: new Color("#a27b6b"), pale: new Color("#ddd3bd"), pane: new Color("#90a3a6"), spandrel: new Color("#6d6a67"), stone: new Color("#e3dbc8"), roof: new Color("#bdbab1"), top: new Color("#8fa0a4"), rim: new Color("#8a7a55"),
};
let m: Sheets = sheets(), solids: Poly[] = [];
const STOREY = 3.05;

export function soyo(city: City): Landmark {
  take(city, 694516007, 1566666481, 1009731654, 1009731655, 1557956464, 1557956481);
  m = sheets(); solids = [];
  college();
  // New York Square: two plans like a C that face each other over a court.
  flats(8, 9, col.pale, [[489, 132.9], [506.8, 130.7], [510.5, 162.9], [492.9, 165.1]]);
  flats(8, 16, col.pale, [[492.9, 165.1], [538.7, 159.4], [541, 177.3], [495.1, 181.5]]);
  flats(8, 8, col.brown, [[497.9, 126.7], [533.5, 122.2], [535.7, 139.2], [508, 142.7], [506.8, 130.7], [498.4, 131.75]]);
  flats(10.5, 9, col.brown, [[571.6, 134.7], [588.4, 132.4], [593.3, 169.2], [576.4, 171.4]]);
  flats(10.5, 17, col.pale, [[547.7, 120.3], [586.6, 120], [588.4, 132.4], [549.9, 137.4]]);
  flats(10, 8, col.brown, [[554.2, 157.4], [574.6, 154.8], [576.4, 171.4], [556.5, 175.3]]);
  // Mercer West and Madison East.
  flats(9.5, 9, col.brown, [[543.5, 89.9], [582.4, 85.2], [583, 93.7], [575.4, 94.8], [575.8, 101.5], [545.5, 105.5]]);
  flats(9, 14, col.deep, [[563.6, 71.2], [580, 69.1], [582.2, 85.2], [565.5, 87.2]]);
  flats(8.5, 8, col.brown, [[543.7, 56.1], [577.4, 51.6], [580, 69.1], [545.8, 72.2]]);
  flats(11, 9, col.brown, [[593.4, 71.9], [627.4, 67.6], [629.2, 86], [624, 86.6], [624.9, 93.3], [617.9, 94.2], [617, 87.5], [595.4, 87.8]]);
  flats(10, 13, col.deep, [[608.4, 52.6], [625.2, 50.4], [627.4, 67.6], [610.4, 69.7]]);
  flats(8, 8, col.brown, [[589.1, 36.3], [622.6, 31.8], [625.2, 50.4], [591.1, 52.8]]);
  return finish(m, [{ at: [435, 165], reach: 80 }, { at: [515, 140], reach: 85 }, { at: [585, 75], reach: 95 }], { solids });
}

/** A part of a block of flats: a stone foot with shops, upright strips of window, and for a high part two storeys of glass on top. */
function flats(ground: number, storeys: number, c: Color, plan: Pt[]) {
  solids.push([ccw(plan)]);
  const r = ccw(plan), foot = ground + 4.6 + (ground < 9 ? 1.2 : 1.9), high = storeys > 12, z1 = foot + (storeys - (high ? 3 : 1)) * STOREY, n = storeys - (high ? 3 : 1);
  shell(m, r, ground - 4, foot, col.stone, (f) => {
    if (f.w < 5) return;
    const k = Math.max(1, Math.round(f.w / 4.6));
    for (const s of parts(-f.w / 2, f.w / 2, k)) { const h = f.w / k / 2 - 0.45; face(m.card, f, oblong(s - h, foot - 4.4, s + h, foot - 0.7), [], 0.02, col.dark); grid(m, f, s - h, foot - 4.4, s + h, foot - 0.7, 3, 2, 0.025); }
  });
  shell(m, r, foot, z1, c, (f) => strips(f, foot, n, 0.02));
  deck(m, r, z1, { roof: col.roof, edge: c });
  if (!high) return;
  const t = grow(r, -0.9), z2 = z1 + 2 * STOREY + 0.4;
  shell(m, t, z1 - 0.6, z2, col.top, (f) => { grid(m, f, -f.w / 2, z1, f.w / 2, z2, Math.max(2, Math.round(f.w / 1.6)), 4, 0.01); });
  deck(m, grow(t, 0.01), z2 + 0.5, { roof: col.roof, edge: col.rim });
  shell(m, grow(t, 0.01), z2, z2 + 0.5, col.rim);
}
function strips(f: Wall, foot: number, n: number, d: number) {
  if (f.w < 3) return;
  const k = Math.max(1, Math.round(f.w / 3.3));
  parts(-f.w / 2 + 0.3, f.w / 2 - 0.3, k).forEach((s, i) => {
    const h = i % 3 === 1 ? 1 : 0.62;
    face(m.card, f, oblong(s - h, foot + 0.5, s + h, foot + n * STOREY - 0.7), [], d, col.spandrel);
    for (let j = 0; j < n; j++) { const z = foot + 0.6 + j * STOREY; face(m.card, f, oblong(s - h + 0.08, z, s + h - 0.08, z + 2), [], d + 0.02, col.pane); if (h > 0.9) line(m.fine, f, s, z, s, z + 2, d + 0.025); line(m.fine, f, s - h, z + 2, s + h, z + 2, d + 0.025); }
    for (const e of [-h, h]) line(m.ink, f, s + e, foot + 0.5, s + e, foot + n * STOREY - 0.7, d + 0.005);
  });
}

function college() {
  const glass = (plan: Pt[], z0: number, z1: number, skip: number[] = []) => {
    const r = ccw(plan);
    solids.push([r]);
    shell(m, r, z0, z1, (i) => (skip.includes(i) ? undefined : col.glass), (f) => {
      const n = Math.max(1, Math.round(f.w / 1.7)), low = Math.max(z0, 3.4);
      grid(m, f, -f.w / 2, low, f.w / 2, z1, n * 2, 1, 0.01);
      for (let z = z1 - 3.75; z > low; z -= 3.75) face(m.card, f, oblong(-f.w / 2 + 0.03, z - 0.25, f.w / 2 - 0.03, z + 0.25), [], 0.03, col.slabs);
      for (let i = 0; i <= n; i++) if (i % 2 === 0) box(m.card, f, -f.w / 2 + (i * f.w) / n - 0.09, Math.max(low, z0 + 0.02), -f.w / 2 + (i * f.w) / n + 0.09, z1 + 0.5, 0.02, 0.42, col.fin);
      line(m.ink, f, -f.w / 2, z1, f.w / 2, z1, 0.07);
    });
    deck(m, r, z1, { roof: col.roof, edge: col.slabs });
  };
  glass([[397.4, 152.8], [416.5, 150.5], [421, 170.5], [410.3, 180.5], [407.8, 177]], 2, 28.4);
  glass([[410.3, 180.5], [421, 170.5], [437, 187], [425.8, 199]], 2, 32);
  glass([[425.8, 199], [437, 187], [457.2, 202], [459.4, 221], [443.5, 212.4]], 2, 37.6);
  glass([[421.4, 170.4], [430.9, 170.8], [438.5, 179.7], [445.8, 186.8], [456.5, 194.9], [457.2, 202], [437, 187]], 2, 16.4);
  glass([[416.7, 147.3], [433, 145.2], [435.5, 164.6], [422.9, 166.2], [420.2, 166.5]], 4, 31);
  glass([[440, 141.3], [456.6, 139.2], [459, 158.2], [442.5, 160.4]], 6, 34.6);
  // The bridge between the two blocks at the south.
  const link = ccw([[433.4, 147.6], [440.6, 146.8], [441.7, 155.4], [434.5, 156.4]]);
  shell(m, link, 12.6, 27, (i) => { const f = [link[i], link[(i + 1) % 4]]; return Math.abs(f[0][0] - f[1][0]) > 4 ? col.glass : undefined; }, (f) => { grid(m, f, -f.w / 2, 12.6, f.w / 2, 27, 5, 4, 0.01); line(m.ink, f, -f.w / 2, 12.6, f.w / 2, 12.6, 0.005); });
  m.card.cap([link], 27, col.roof); m.card.cap([link], 12.6, col.slabs, true);
}

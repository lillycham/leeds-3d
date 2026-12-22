import { existsSync } from "node:fs";
import { fromFile } from "geotiff";
import type { Poly } from "./geom.ts";

export type Raster = (e: number, n: number) => number;

/** Reads a height raster and returns a lookup by National Grid position. NaN where there is no data. */
export async function raster(path: string): Promise<Raster | undefined> {
  if (!existsSync(path)) return;
  const img = await (await fromFile(path)).getImage();
  const data = (await img.readRasters({ interleave: true })) as unknown as ArrayLike<number>;
  const w = img.getWidth(), h = img.getHeight();
  const [x0, y0, x1, y1] = img.getBoundingBox();
  return (e, n) => {
    const i = Math.floor(((e - x0) / (x1 - x0)) * w), j = Math.floor(((y1 - n) / (y1 - y0)) * h);
    const v = i >= 0 && j >= 0 && i < w && j < h ? data[j * w + i] : NaN;
    return v > -50 && v < 1000 ? v : NaN;
  };
}

/** The x/y nudge that puts the sharpest height drop on the footprint walls. */
export function align(polys: Poly[], read: Raster, reach = 4, step = 0.5) {
  const probes: [number, number, number, number][] = [];
  for (const [r] of polys)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const dx = r[i][0] - r[j][0], dy = r[i][1] - r[j][1], l = Math.hypot(dx, dy);
      for (let t = 2; t < l - 2; t += 3) probes.push([r[j][0] + (dx * t) / l, r[j][1] + (dy * t) / l, dy / l, -dx / l]);
    }
  const tried: { dx: number; dy: number; score: number }[] = [];
  for (let dx = -reach; dx <= reach; dx += step)
    for (let dy = -reach; dy <= reach; dy += step) {
      let sum = 0, n = 0;
      for (const [x, y, nx, ny] of probes) {
        const d = read(x + dx - nx * 1.2, y + dy - ny * 1.2) - read(x + dx + nx * 1.2, y + dy + ny * 1.2);
        if (Number.isFinite(d)) { sum += Math.max(-3, Math.min(8, d)); n++; } // one tower must not decide it
      }
      if (n) tried.push({ dx, dy, score: sum / n });
    }
  // Small shifts around the right one score alike, so take the middle of the best group.
  const top = Math.max(...tried.map((t) => t.score));
  const good = tried.filter((t) => t.score > top * 0.97);
  const avg = (f: (t: (typeof good)[0]) => number) => good.reduce((s, t) => s + f(t), 0) / (good.length || 1);
  return { dx: avg((t) => t.dx), dy: avg((t) => t.dy), score: top };
}

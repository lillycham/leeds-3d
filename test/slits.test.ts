import assert from "node:assert/strict";
import { test } from "node:test";
import { slice } from "../src/move/slice.ts";
import { model } from "./model.ts";

test("no slit of daylight shows beside a door of the Corn Exchange", () => {
  const { made, levels } = model(), corn = made.find((l) => l.pits?.length)!, cuts = slice([corn.group], levels, [1.65])[0];
  for (const { f, end } of corn.ways!) for (const along of [-0.8, 0.7]) for (const off of [-0.5, 0, 0.5]) {
    const l = Math.hypot(end![0] - f.o[0], end![1] - f.o[1]), u = [(end![0] - f.o[0]) / l, (end![1] - f.o[1]) / l];
    const o = [end![0] + u[0] * along - u[1] * off, end![1] + u[1] * along + u[0] * off], z = levels.at(o[0], o[1]), here = cuts.filter((c) => c[2] === undefined || Math.abs(c[2] - z) < 0.35);
    // A ray may leave by any of the open doors.
    const leaves = (d: number[]) => corn.ways!.some((w) => { const way = d[0] * w.f.n[0] + d[1] * w.f.n[1], t = ((w.f.o[0] - o[0]) * w.f.n[0] + (w.f.o[1] - o[1]) * w.f.n[1]) / way; return way > 0 && t > 0 && Math.abs((o[0] + d[0] * t - w.f.o[0]) * w.f.t[0] + (o[1] + d[1] * t - w.f.o[1]) * w.f.t[1]) < 0.75; });
    let out = 0;
    // Look all the way round, finely enough to find a gap of a centimetre.
    for (let i = 0; i < 7200; i++) {
      const a = (i / 7200) * 2 * Math.PI, d = [Math.cos(a), Math.sin(a)];
      const hit = here.some(([p, q]) => { const x = p[0] - o[0], y = p[1] - o[1], ex = q[0] - p[0], ey = q[1] - p[1], k = d[0] * ey - d[1] * ex; if (Math.abs(k) < 1e-12) return false; const s = (x * ey - y * ex) / k, t = (x * d[1] - y * d[0]) / k; return s > 0 && t >= -1e-6 && t <= 1 + 1e-6; });
      if (!hit && !leaves(d)) out++;
    }
    assert.equal(out, 0, `${out} rays get out beside the door at ${f.o.map((v) => v.toFixed(0))}`);
  }
});

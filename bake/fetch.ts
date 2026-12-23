// Downloads the raw data once into data/raw. Anything already there is kept.
// `node bake/fetch.ts osm` skips the lidar. `node bake/fetch.ts wide` gets the 3 by 3 board instead.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { BBOX, GRID, WIDE } from "./area.ts";

const wide = process.argv[2] === "wide";
const RAW = wide ? "data/raw/wide" : "data/raw";
const UA = "osm-building-query/1.0";
const EA = "https://environment.data.gov.uk/spatialdata";
const GAP_MS = 4 * 60_000;
const TRIES = 10;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, timeout: number) {
  const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

async function osm(name: string, { w, s, e, n }: typeof BBOX) {
  const out = `${RAW}/${name}.json`;
  if (existsSync(out)) return;
  writeFileSync(out, await get(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`, 40_000));
  console.log(`${name}: saved`);
}

/** Coverage names carry a dataset id, so ask the service instead of hard-coding it. */
async function lidar(name: string, service: string) {
  const out = `${RAW}/${name}.tif`;
  if (existsSync(out)) return true;
  const wcs = `${EA}/${service}/wcs?service=WCS&version=2.0.1`;
  const caps = (await get(`${wcs}&request=GetCapabilities`, 60_000)).toString();
  const id = caps.match(/CoverageId>([^<]*Elevation[^<]*)</)?.[1];
  if (!id) throw new Error("no elevation coverage listed");
  const { x0, y0, x1, y1 } = wide ? WIDE.grid : GRID;
  const tif = await get(
    `${wcs}&request=GetCoverage&coverageId=${id}&subset=E(${x0},${x1})&subset=N(${y0},${y1})&format=image/tiff`,
    180_000,
  );
  const magic = tif.subarray(0, 2).toString();
  if (magic !== "II" && magic !== "MM") throw new Error("reply is not a TIFF");
  writeFileSync(out, tif);
  console.log(`${name}: saved ${tif.length} bytes`);
  return true;
}

mkdirSync(RAW, { recursive: true });
// The server limits the nodes in one reply, so the wide board comes in nine parts.
if (wide) for (const [i, cell] of WIDE.cells.entries()) await osm(`osm-${i}`, cell);
else await osm("osm", BBOX);
if (process.argv[2] === "osm") process.exit(0);

// The lidar server rate-limits hard. One request at a time, with a long gap after a refusal.
const wanted: [string, string][] = [
  ["dsm", "lidar-composite-digital-surface-model-last-return-dsm-1m"],
  ["dtm", "lidar-composite-digital-terrain-model-dtm-1m"],
];
let left = TRIES;
for (const [name, service] of wanted) {
  while (left > 0) {
    try {
      if (await lidar(name, service)) break;
    } catch (e) {
      left--;
      console.log(`${new Date().toISOString().slice(11, 19)} ${name}: ${(e as Error).message}, ${left} tries left`);
      if (left > 0) await sleep(GAP_MS);
    }
  }
}

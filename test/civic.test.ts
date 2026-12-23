import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Pt } from "../src/city/types.ts";
import { tolls } from "../src/landmarks/townhall.ts";
import { model } from "./model.ts";

const { walls: w, levels, made, city } = model("nw");
w.put(JSON.parse(readFileSync("public/tiles/w.json", "utf8"))); // the forecourt and the gardens run on into the next tile

/** The places along each way, and how far up the last one is from the first. */
const WAYS: Record<string, [places: Pt[], up: number]> = {
  "the Headrow to the doors of the Town Hall": [[[-561, 252], [-560.6, 262], [-560.5, 276], [-560.4, 284.2]], 4.8],
  "along the colonnade": [[[-545, 282.5], [-560, 282.6], [-575, 282.8]], 0],
  "the Town Hall from Calverley Street, by the south flight": [[[-526.6, 306], [-530.3, 309], [-530.3, 316.5]], 2.2],
  "the Town Hall from Calverley Street, by the north flight": [[[-526.6, 328], [-530, 324], [-530.2, 317]], 1.9],
  "the Town Hall from Great George Street": [[[-559, 364], [-559.2, 356.9]], 2],
  "the main door of the Library": [[[-518, 310.1], [-511.3, 310.1]], 2.4],
  "the gardens to the door of the Art Gallery": [[[-470.5, 262], [-470.5, 270], [-470.3, 276]], 2.6],
  "along the terrace of the Art Gallery": [[[-477, 270], [-441, 270.5]], 0],
  "the gardens to the slot of the Henry Moore Institute": [[[-413.3, 268], [-412.6, 280.2]], 0.95],
  "Alexander Street, under the bridge": [[[-430.3, 290], [-430.4, 298], [-430.6, 308]], 0.4],
  "Millennium Square to the doors of the Civic Hall": [[[-488.2, 470], [-487.6, 488], [-486.3, 500.6]], 2.3],
  "the door on Portland Crescent": [[[-438.6, 527], [-448, 531.9], [-449.9, 533]], 0],
  "past the owls and over the square": [[[-508, 440], [-488, 455], [-490, 484], [-470, 474], [-425, 450]], 2.4],
  "through Mandela Gardens": [[[-494.3, 381], [-494.3, 399.5], [-500, 401], [-501.5, 418], [-495, 430]], 2.7],
  "the steps of the Museum": [[[-398.7, 455.9], [-391, 457.8]], 2.4],
  "the west porch of the Cathedral": [[[-398, 353.4], [-391.6, 354.1]], 0.9],
  "the south porch of the Cathedral": [[[-383, 337], [-383.25, 340.9]], 0.1],
};

for (const [name, [[first, ...rest], up]] of Object.entries(WAYS)) test(`you can walk ${name}`, () => {
  let at = first, z = levels.at(...at);
  const from = z;
  assert.ok(w.free(...at, 0.35, z), `no room at the start: ${at}`);
  for (const to of rest) {
    at = w.walk(at, to[0] - at[0], to[1] - at[1], 0.35, z); z = w.z;
    assert.ok(Math.hypot(at[0] - to[0], at[1] - to[1]) < 0.6, `stopped at ${at.map((v) => v.toFixed(1))}, ${(z - from).toFixed(2)} up, on the way to ${to}`);
  }
  assert.ok(Math.abs(z - from - up) < 0.5, `${(z - from).toFixed(2)} up at the end, not ${up}`);
});

test("nobody walks off the terrace of the Art Gallery to the ground beside the Library", () => {
  w.walk([-476, 272.5], -6, 0, 0.35, levels.at(-476, 272.5));
  assert.ok(Math.abs(w.z - levels.at(-476, 272.5)) < 0.1);
});

test("the bell of the Town Hall strikes the hours and nothing else", () => {
  assert.equal(tolls(new Date(2026, 5, 1, 15, 0)).length, 3);
  assert.equal(tolls(new Date(2026, 5, 1, 0, 0)).length, 12);
  assert.equal(tolls(new Date(2026, 5, 1, 12, 0)).length, 12);
  for (const minute of [1, 15, 30, 45]) assert.equal(tolls(new Date(2026, 5, 1, 15, minute)).length, 0);
  assert.ok(tolls(new Date(2026, 5, 1, 12, 0)).every((t) => t < 60), "the last blow falls after the minute");
  const chimes = made.flatMap((l) => l.chime ?? []);
  assert.equal(chimes.length, 1);
  assert.deepEqual([...new Set(chimes[0].blows(new Date(2026, 5, 1, 9, 0)).map((b) => b.hz))], [246.25]);
});

test("the civic buildings replace their plain ones", () => {
  const gone = [27779500, 78425269, 78507133, 61979197, 78507122, 177863486];
  assert.deepEqual(city.buildings.filter((b) => gone.includes(b.id)).map((b) => b.id), []);
});

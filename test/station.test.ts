import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Font } from "three/addons/loaders/FontLoader.js";
import { groundHeight } from "../src/city/ground.ts";
import type { City, Pt } from "../src/city/types.ts";
import { Levels } from "../src/move/levels.ts";
import { Walls } from "../src/move/walls.ts";
import { build } from "../src/tiles.ts";

const read = (file: string) => JSON.parse(readFileSync(`public/${file}.json`, "utf8"));

/** The station lies on several tiles, so put them together the way the page does it. */
function board() {
  const middle: City = read("city"), height = groundHeight(middle), levels = new Levels(height), roman = new Font(read("letters").roman);
  const [first, ...rest] = [middle, ...["w", "sw", "s"].map((id): City => read(`tiles/${id}`))].map((city) => ({ city, built: build(city, height, levels, roman) }));
  const walls = new Walls(first.city, first.built.special.flatMap((l) => l.solids), first.built.lines, levels);
  for (const { city, built } of rest) walls.put(city, built.special.flatMap((l) => l.solids), built.lines);
  return { walls, levels };
}
const { walls, levels } = board();

/** Walks from point to point from a height, and says where it stopped short. */
function walk(name: string, z: number, [first, ...rest]: Pt[], end: number) {
  let at = first, h = levels.at(...at, z);
  if (Math.abs(h - z) > 0.7) return `${name}: the floor at the start is at ${h.toFixed(2)}, not ${z}`;
  if (!walls.free(...at, 0.35, h)) return `${name}: no room at the start`;
  for (const to of rest) {
    at = walls.walk(at, to[0] - at[0], to[1] - at[1], 0.35, h);
    h = walls.z;
    if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 1) return `${name}: stopped at ${at.map((v) => v.toFixed(1))}, height ${h.toFixed(1)}, on the way to ${to}`;
  }
  return Math.abs(h - end) > 0.7 ? `${name}: ended at height ${h.toFixed(2)}, not ${end}` : undefined;
}

test("every way into and through the station can be walked", () => {
  const stuck = [
    walk("Neville Street", 4, [[-346, -250], [-346.5, -290], [-352, -340], [-354.5, -371], [-356, -380]], 1.6),
    walk("the Dark Arches", 2, [[-353, -353], [-375, -355.6], [-416, -361.3], [-458, -369.5], [-496, -377.5]], 3.2),
    walk("Little Neville Street", 2.7, [[-416.3, -361.5], [-417.8, -376], [-419.2, -388], [-419.6, -393]], 1),
    walk("out to Granary Wharf", 3.2, [[-496, -377.5], [-503.4, -380.5], [-499.5, -396], [-496.6, -408.5], [-495.8, -412.5]], 1.8),
    walk("Swinegate", 3.4, [[-279, -264], [-270, -269], [-258.5, -277], [-238, -296], [-217, -315.5], [-212, -320]], 1.7),
    walk("New Station Street from City Square", 8.2, [[-392.4, -158], [-392.4, -172], [-392, -190], [-389.8, -215], [-381, -238], [-374, -252], [-366, -263], [-340, -269], [-300, -270.5], [-270, -272], [-258.5, -264.5], [-250, -251], [-246, -230], [-245, -205]], 6.9),
    walk("the wide steps", 5.4, [[-360, -220.6], [-369, -225], [-378, -229.4]], 8.7),
    walk("the narrow steps", 5.7, [[-374.6, -211.5], [-380, -216.6], [-385.6, -221.8]], 8.3),
    walk("the front of the station to the trains", 9.5, [[-381, -262], [-386.6, -266], [-405, -279], [-425.75, -303.1], [-430.4, -306.9], [-438, -315]], 9.6),
    walk("the north concourse from Princes Square", 8.2, [[-478, -205.5], [-471.5, -201.2], [-461.5, -194.2], [-452, -205], [-425.5, -240], [-419, -248.5], [-409, -262.5], [-405, -278]], 9.6),
    walk("the north concourse from City Square", 8.3, [[-472.8, -173.5], [-468.5, -185], [-461, -194]], 8.25),
    walk("over the west footbridge to platform 16", 9.6, [[-440.5, -308.4], [-446, -310.6], [-459, -319.2], [-474.2, -329], [-475.6, -334], [-472.1, -351.1], [-468.4, -369.3], [-467.5, -380.6], [-467.2, -384], [-464.8, -394], [-462.2, -396], [-452.6, -393.8], [-449.5, -393.1]], 9.6),
    walk("platform 9 from the footbridge", 15.2, [[-472.1, -351.1], [-469.5, -350.2], [-459, -345.3], [-450, -341.6]], 9.6),
    walk("platform 12 from the footbridge", 15.2, [[-468.4, -369.3], [-466, -368.8], [-455, -365.6], [-448, -363]], 9.6),
    walk("platform 15 from the footbridge", 15.2, [[-466.2, -380], [-463.8, -379.5], [-453.4, -376.3], [-448, -375]], 9.6),
    walk("the east footbridge", 10, [[-357, -305.6], [-353.6, -304.9], [-342.7, -302.8], [-340.7, -303.5], [-342.3, -318.3], [-344.2, -338.9], [-346.5, -362.5], [-348.8, -363.6], [-359.6, -366.5], [-363, -367.4]], 10),
    walk("from the Dark Arches through the south entrance to the trains", 3.2, [[-483, -374.8], [-480.5, -378.5], [-465, -401], [-464.4, -402.2], [-464.5, -403.4], [-462.8, -414.6], [-462.6, -416.4], [-465.3, -416.8], [-465.6, -414.9], [-467.3, -403.4], [-467.6, -402], [-467.5, -390], [-467.5, -382.5], [-467.6, -377]], 15.2),
    walk("into the south entrance from the west bank", 3.6, [[-483, -410.1], [-477, -408.6], [-475, -409.2], [-471.5, -408.2], [-468, -409]], 3.6),
  ].filter(Boolean);
  assert.deepEqual(stuck, []);
});

test("nobody falls off a platform, or walks through a train or into the river", () => {
  const on = (z: number, from: Pt, to: Pt) => { const p = walls.walk(from, to[0] - from[0], to[1] - from[1], 0.35, levels.at(...from, z)); return { p, z: walls.z }; };
  assert.ok(on(9.6, [-450, -341.6], [-445, -355]).z > 9.3, "fell from platform 11");
  assert.ok(on(3.2, [-490, -376], [-494, -362]).p[1] < -371, "walked into the river");
  assert.ok(!walls.free(-330, -305.4, 0.35, 9.25), "there is room in a train");
});

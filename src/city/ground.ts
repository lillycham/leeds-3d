import { CanvasTexture, Color, Group, LineSegments, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { CARD, DESK, ink, paper } from "../paper.ts";
import { Sheet } from "./mesh.ts";
import type { City, Poly, Pt } from "./types.ts";

export type Height = (x: number, y: number) => number;
const THICK = 8;

export function groundHeight(city: City): Height {
  const g = city.ground;
  if (!g) return () => 0;
  const { x0, y0 } = g;
  return (x, y) => {
    const u = Math.max(0, Math.min(g.nx - 1.001, (x - x0) / g.step)), v = Math.max(0, Math.min(g.ny - 1.001, (y - y0) / g.step));
    const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
    const z = (a: number, b: number) => g.z[b * g.nx + a];
    return (z(i, j) * (1 - s) + z(i + 1, j) * s) * (1 - t) + (z(i, j + 1) * (1 - s) + z(i + 1, j + 1) * s) * t;
  };
}

type Board = City["board"];

/** One tile of the board: streets are drawn on it like a printed map. */
export function ground(city: City, height: Height, anisotropy: number, pits: Pt[][] = []): Group {
  const [x0, y0, x1, y1] = city.board, w = x1 - x0, d = y1 - y0;
  const map = new CanvasTexture(draw(city, pits));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = anisotropy;

  const top = new PlaneGeometry(w, d, Math.round(w / 4), Math.round(d / 4)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, -(y0 + y1) / 2);
  const p = top.getAttribute("position"), nor = top.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = -p.getZ(i);
    p.setY(i, height(x, y));
    // Analytical normals from the shared height field keep shading seamless across tile boundaries.
    const dx = (height(x + 1, y) - height(x - 1, y)) / 2, dy = (height(x, y + 1) - height(x, y - 1)) / 2;
    const l = Math.hypot(dx, 1, dy);
    nor.setXYZ(i, -dx / l, 1 / l, dy / l);
  }
  const board = new Mesh(top, new MeshLambertMaterial({ map, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  board.receiveShadow = true;

  const kerb = new Sheet(), edge = (a: Pt, b: Pt) => [[0, x0], [1, y0], [0, x1], [1, y1]].some(([k, v]) => Math.abs(a[k] - v) < 0.02 && Math.abs(b[k] - v) < 0.02);
  for (const r of city.kerbs) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); // short pieces follow the slope
    if (edge(a, b)) return; // the street goes on in the next tile
    const at = (t: number) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return [x, y, height(x, y) + 0.03]; };
    for (let k = 0; k < n; k++) kerb.line(at(k / n), at((k + 1) / n));
  });
  return new Group().add(board, new LineSegments(kerb.edges(), ink));
}

/** The cut edge round all the tiles, and the desk that the model stands on. */
export function plinth([x0, y0, x1, y1]: Board, height: Height): Group {
  const side = new Sheet(), rim: Pt[] = [];
  const edge = (a: Pt, b: Pt) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let i = 0; i < n; i++) rim.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  const E = 0.03; // clear of the buildings that the edge cuts through
  edge([x0 - E, y0 - E], [x1 + E, y0 - E]); edge([x1 + E, y0 - E], [x1 + E, y1 + E]); edge([x1 + E, y1 + E], [x0 - E, y1 + E]); edge([x0 - E, y1 + E], [x0 - E, y0 - E]);
  side.walls([rim], -THICK, ([x, y]) => height(x, y), new Color("#efe8d6"), 0.94);
  const sides = new Mesh(side.mesh(), paper);
  sides.castShadow = true;

  const desk = new Mesh(new PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2).translate(0, -THICK, 0), new MeshLambertMaterial({ color: DESK }));
  desk.receiveShadow = true;
  return new Group().add(sides, desk);
}

function draw(city: City, pits: Pt[][]) {
  // The middle has the most to see. Nine maps of its size would fill the memory of a small graphics card.
  const [x0, y0, x1, y1] = city.board, S = city.id === "c" ? 4096 : 2048;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = CARD;
  g.fillRect(0, 0, S, S);
  g.scale(S / (x1 - x0), S / (y1 - y0));
  g.translate(-x0, y1);
  g.lineCap = g.lineJoin = "round";
  const path = (l: Pt[]) => { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, -y) : g.moveTo(x, -y))); };

  const area = (p: Poly, fill: string, edge: string) => {
    g.beginPath();
    for (const r of p) { r.forEach(([x, y], i) => (i ? g.lineTo(x, -y) : g.moveTo(x, -y))); g.closePath(); }
    g.fillStyle = fill; g.fill("evenodd");
    g.strokeStyle = edge; g.lineWidth = 0.4; g.stroke();
  };
  for (const p of city.greens) area(p, "#dfe0c0", "#c9cba4");
  for (const p of city.water) area(p, "#bccbc8", "#8fa3a1");

  const order = [...city.streets].sort((a, b) => a.w - b.w);
  const foot = (k: string) => /footway|path|steps|cycleway/.test(k);
  for (const s of order) {
    path(s.line);
    g.lineWidth = s.w;
    g.strokeStyle = s.roofed ? "#ead9b8" : foot(s.kind) ? "#f1ead7" : s.kind === "pedestrian" ? "#ede2c8" : "#ddd5c3";
    g.stroke();
  }

  for (const [r] of city.sites) {
    g.save();
    path([...r, r[0]]);
    g.fillStyle = "#efe6d0"; g.fill(); g.clip();
    g.strokeStyle = "#cdb98f"; g.lineWidth = 0.35;
    for (let t = x0 - 600; t < x1 + 600; t += 5) { g.beginPath(); g.moveTo(t, -y0); g.lineTo(t + (y1 - y0), -y1); g.stroke(); }
    g.restore();
    path([...r, r[0]]); g.setLineDash([2.5, 1.5]); g.strokeStyle = "#a08a64"; g.lineWidth = 0.5; g.stroke(); g.setLineDash([]);
  }

  // Rooms below the street are cut out of the board.
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  for (const r of pits) { path([...r, r[0]]); g.fill(); }
  return c;
}

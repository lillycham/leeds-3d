import { CanvasTexture, Color, Group, LineSegments, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { CARD, DESK, INK, ink, paper } from "../paper.ts";
import { Sheet } from "./mesh.ts";
import type { City, Pt } from "./types.ts";

export type Height = (x: number, y: number) => number;
const THICK = 5;

export function groundHeight(city: City): Height {
  const g = city.ground;
  if (!g) return () => 0;
  const [x0, y0] = city.board;
  return (x, y) => {
    const u = Math.max(0, Math.min(g.nx - 1.001, (x - x0) / g.step)), v = Math.max(0, Math.min(g.ny - 1.001, (y - y0) / g.step));
    const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
    const z = (a: number, b: number) => g.z[b * g.nx + a];
    return (z(i, j) * (1 - s) + z(i + 1, j) * s) * (1 - t) + (z(i, j + 1) * (1 - s) + z(i + 1, j + 1) * s) * t;
  };
}

/** The base board: streets and their names are drawn on it like a printed map. */
export function ground(city: City, height: Height, anisotropy: number): Group {
  const [x0, y0, x1, y1] = city.board, w = x1 - x0, d = y1 - y0;
  const map = new CanvasTexture(draw(city));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = anisotropy;

  const top = new PlaneGeometry(w, d, Math.round(w / 4), Math.round(d / 4)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, -(y0 + y1) / 2);
  const p = top.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), -p.getZ(i)));
  top.computeVertexNormals();
  const board = new Mesh(top, new MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  board.receiveShadow = true;

  const side = new Sheet(), rim: Pt[] = [];
  const n = 60, edge = (a: Pt, b: Pt) => { for (let i = 0; i < n; i++) rim.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
  edge([x0, y0], [x1, y0]); edge([x1, y0], [x1, y1]); edge([x1, y1], [x0, y1]); edge([x0, y1], [x0, y0]);
  side.walls([rim], -THICK, ([x, y]) => height(x, y), new Color("#efe8d6"), 0.94);
  const sides = new Mesh(side.mesh(), paper);
  sides.castShadow = true;

  const kerb = new Sheet();
  for (const r of city.kerbs) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); // short pieces follow the slope
    const at = (t: number) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return [x, y, height(x, y) + 0.03]; };
    for (let k = 0; k < n; k++) kerb.line(at(k / n), at((k + 1) / n));
  });

  const desk = new Mesh(new PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2).translate(0, -THICK, 0), new MeshLambertMaterial({ color: DESK }));
  desk.receiveShadow = true;
  return new Group().add(board, sides, desk, new LineSegments(kerb.edges(), ink));
}

function draw(city: City) {
  const [x0, y0, x1, y1] = city.board, S = 4096;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = CARD;
  g.fillRect(0, 0, S, S);
  g.scale(S / (x1 - x0), S / (y1 - y0));
  g.translate(-x0, y1);
  g.lineCap = g.lineJoin = "round";
  const path = (l: Pt[]) => { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, -y) : g.moveTo(x, -y))); };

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

  names(city, g);
  return c;
}

/** One name per street, along its longest straight run, if it fits. */
function names(city: City, g: CanvasRenderingContext2D) {
  const best = new Map<string, { a: Pt; b: Pt; l: number; w: number }>();
  for (const s of city.streets) {
    if (!s.name || s.roofed) continue;
    for (let i = 1; i < s.line.length; i++) {
      const a = s.line[i - 1], b = s.line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > (best.get(s.name)?.l ?? 0)) best.set(s.name, { a, b, l, w: s.w });
    }
  }
  g.fillStyle = INK;
  g.globalAlpha = 0.8;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [name, { a, b, l, w }] of best) {
    const size = Math.min(5, w * 0.62);
    g.font = `italic ${size}px Charter, "Bitstream Charter", Georgia, serif`;
    if (size < 1.4 || g.measureText(name).width > l * 1.5) continue;
    let t = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    if (t > Math.PI / 2 || t <= -Math.PI / 2) t += Math.PI;
    g.save();
    g.translate((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2);
    g.rotate(t);
    g.fillText(name, 0, 0);
    g.restore();
  }
  g.globalAlpha = 1;
}

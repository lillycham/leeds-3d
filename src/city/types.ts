export type Pt = [number, number];
export type Poly = Pt[][];

/** How a roof was read from the lidar. Heights are metres above the building's base. */
export type Roof =
  | { kind: "flat" }
  /** Two planes meeting on a ridge through `at`, running along angle `a`; `half` is ridge to eaves. */
  | { kind: "pitched"; at: Pt; a: number; half: number; ridge: number }
  /** Card layers above the main height. */
  | { kind: "stepped"; layers: { h: number; polys: Poly[] }[] }
  | ({ kind: "folded" } & Fold);

/** Facets as x, y, z triples, and the wall tops as pairs of points with the building on the left. */
export type Fold = { tris: number[]; rim: number[] };

export type Building = {
  id: number;
  name?: string;
  polys: Poly[];
  /** Ground-floor outline, when a yard passes underneath. */
  low?: Poly[];
  h: number;
  src: "lidar" | "tag" | "levels" | "guess";
  levels?: number;
  material?: string;
  use: string;
  seed: number;
  roof: Roof;
};
export type Street = { name: string; kind: string; line: Pt[]; w: number; roofed: boolean };
export type City = {
  board: [number, number, number, number];
  /** Heights in metres above the lowest point, row by row from the south-west. Absent until baked from lidar. */
  ground?: { step: number; nx: number; ny: number; z: number[] };
  /** Closed outlines of the carriageways. */
  kerbs: Pt[][];
  buildings: Building[];
  streets: Street[];
  arcades: { name: string; line: Pt[]; w: number; h: number }[];
  trees: Pt[];
  /** Building sites. */
  sites: Poly[];
  shops: { name: string; at: Pt }[];
};

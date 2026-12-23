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

/**
 * Facets as x, y, z triples, and the wall tops as pairs of points with the building on the left. `steps` are the walls
 * between two pieces of the roof: x, y, foot, top at each end, with the higher piece on the left. Foot and top are the
 * same along a fold.
 */
export type Fold = { tris: number[]; rim: number[]; steps: number[] };

export type Windows = "sash" | "pair" | "round" | "bay" | "wide" | "strip" | "blank";

export type Cap = "dome" | "cone" | "tent" | "globe";
/** What stands on top of a front. */
export type Trim =
  | { kind: "turret"; at: Pt; cap: Cap; r: number }
  | { kind: "ends"; cap: Cap; r: number }
  | { kind: "gables"; n: number; shape: "point" | "curve" | "pediment"; street: string }
  | { kind: "timeball" };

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
  /** Window bays on the main front, and their pattern, where a source says. */
  bays?: number;
  windows?: Windows;
  /** Wall colour, and the street that the bays and trims are on. */
  tint?: string;
  main?: string;
  /** One outline that holds several different fronts. */
  mixed?: boolean;
  /** No shops on the ground floor. */
  shopless?: boolean;
  trims?: Trim[];
  use: string;
  seed: number;
  roof: Roof;
};
/** A ground-floor business. The larger ones have an outline of their own on the map. */
export type Shop = { name: string; at: Pt; kind: string; street?: string; area?: Pt[]; /** A stall in a market hall, with no front on a street. */ stall?: boolean };
export type Street = { name: string; kind: string; line: Pt[]; w: number; roofed: boolean };
/** A road or path in the air. Each point has a height, on the same scale as the ground. */
export type Bridge = { name: string; kind: string; line: [x: number, y: number, z: number][]; w: number };
/** One tile of the model. The middle one also has the ground of all. */
export type City = {
  /** Its place: "c" in the middle, then "n", "ne" and so on. The row south of "s" is "ssw", "ss" and "sse". */
  id: string;
  board: [number, number, number, number];
  /** Heights in metres above the lowest point, row by row from the south-west. Absent until baked from lidar. */
  ground?: { x0: number; y0: number; step: number; nx: number; ny: number; z: number[] };
  /** Closed outlines of the carriageways. */
  kerbs: Pt[][];
  buildings: Building[];
  streets: Street[];
  arcades: { name: string; line: Pt[]; w: number; h: number }[];
  trees: Pt[];
  /** Building sites. */
  sites: Poly[];
  water: Poly[];
  /** Parks, lawns and churchyards. */
  greens: Poly[];
  bridges: Bridge[];
  shops: Shop[];
};

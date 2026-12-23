// Turns a font into outlines for the characters the model needs: public/letters.json,
// in the format three's FontLoader reads. Run in the dev shell, which sets LETTER_FONTS.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import opentype from "opentype.js";
import type { City } from "../src/city/types.ts";

const dir = process.env.LETTER_FONTS;
if (!dir) throw new Error("LETTER_FONTS is not set: run this in `nix develop`");
const cities: City[] = ["city.json", ...readdirSync("public/tiles").sort().map((f) => `tiles/${f}`)].map((f) => JSON.parse(readFileSync(`public/${f}`, "utf8")));

function subset(name: string, text: string[]) {
  const file = readFileSync(`${dir}/${name}.ttf`);
  const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  const wanted = new Set([" ", "?", ...text.flatMap((t) => [...t])]);
  console.log(`${name}: ${wanted.size} letters`);
  return {
    // The Open Font License keeps the font's own name for the original.
    familyName: "Street letters",
    original_font_information: { note: "Subset outlines derived from Charis, SIL Open Font License 1.1. See letters-license.txt." },
    resolution: font.unitsPerEm,
    boundingBox: { yMin: font.descender, yMax: font.ascender },
    underlineThickness: 0,
    glyphs: Object.fromEntries([...wanted].map((c) => [c, outline(font, c)])),
  };
}

function outline(font: opentype.Font, c: string) {
  const g = font.charToGlyph(c);
  if (g.index === 0) throw new Error(`the font has no "${c}"`);
  const o = g.path.commands.flatMap((p) => {
    switch (p.type) {
      case "M": return ["m", p.x, p.y];
      case "L": return ["l", p.x, p.y];
      case "Q": return ["q", p.x, p.y, p.x1, p.y1];
      case "C": return ["b", p.x, p.y, p.x1, p.y1, p.x2, p.y2];
      case "Z": return [];
    }
  });
  return { ha: Math.round(g.advanceWidth), o: o.map((v) => (typeof v === "number" ? Math.round(v) : v)).join(" ") };
}

writeFileSync("public/letters.json", JSON.stringify({
  italic: subset("Charis-Italic", cities.flatMap((c) => c.streets.map((s) => s.name))), // street names
  roman: subset("Charis-Regular", ["HOWARD ASSEMBLY ROOM", "CITY VARIETIES MUSIC HALL", "CIRCLE & BOXES", "THE WHITE SWAN", "first direct arena", "MERRION CENTRE", "Welcome to Morrisons Merrion Centre", "Coffee Shop", "Natural Born Cobblers", "Hygge", "St Gemma's Hospice", "The Mini Mall", "Town Centre House", "La Fiesta", "Lano Noodles", "PureGym", "BELGRAVE MUSIC HALL & CANTEEN", "BBC Yorkshire", "LEEDS CONSERVATOIRE", "northern ballet", "Phoenix Dance Theatre", "LEEDS CITY BUS STATION", "Coaches", "Toilets", "M 0123456789", "CORN EXCHANGE", "LEEDS CITY MARKETS", "COUNTY ARCADE", "VICTORIA QUARTER", "1900", "THORNTON'S ARCADE", "T 1877 A", "John Lewis", "QUEEN'S ARCADE", "CENTRAL ARCADE", "KIRKGATE MARKET", "THE 1875 1976 1981 HALL", "CALLS LANDING", "LEEDS BRIDGE HOUSE", "WHARF CHAMBERS", "LEEDS CIVIC TRUST", "SHEARS YARD", "velocity east west south", ...cities.flatMap((c) => c.shops.map((s) => s.name))]), // carved words and shop names
}));

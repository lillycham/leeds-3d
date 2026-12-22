declare module "opentype.js" {
  namespace opentype {
    type Command = { type: "M" | "L" | "Q" | "C" | "Z"; x: number; y: number; x1: number; y1: number; x2: number; y2: number };
    type Glyph = { index: number; advanceWidth: number; path: { commands: Command[] } };
    type Font = { unitsPerEm: number; ascender: number; descender: number; charToGlyph(c: string): Glyph };
    function parse(b: ArrayBuffer): Font;
  }
  export default opentype;
}

import proj4 from "proj4";

// The seven-parameter shift is good to a few metres. Over an area this small the
// leftover error is constant, so main.ts takes it out with one x/y nudge (see align.ts).
const BNG =
  "+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy " +
  "+towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 +units=m +no_defs";

const p = proj4("WGS84", BNG);

/** Longitude and latitude to National Grid easting and northing, in metres. */
export const toGrid = (lon: number, lat: number) => p.forward([lon, lat]) as [number, number];

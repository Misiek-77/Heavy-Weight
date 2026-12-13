/**
 * Makes a cut-out exercise drawing read at a glance on a phone: darker outlines and shading on the grey figure and
 * equipment, and the working muscles in the same deep green as the muscle charts. The amber weights keep their
 * colour; only their dark edges get darker.
 *
 * Used by import-cutout.mjs on every frame it writes. Works on RGBA pixel data in place; run it once per image,
 * since a second pass would darken again.
 */

/** The green of the main working muscles, shared with cutout-muscles.mjs. */
export const MUSCLE_GREEN = [20, 130, 84];
/** Luminance of the generator's own muscle green, which the new green is scaled against to keep its shading. */
const SOURCE_GREEN_LIGHT = 124;

/** @param {Uint8Array | Buffer} d RGBA pixels */
export function strengthenCutout(d) {
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const L = 0.299 * r + 0.587 * g + 0.114 * b;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (g - Math.max(r, b) > 20) {
      // Lines inside a muscle stay darker than its fill.
      const shade = Math.min(1.15, L / SOURCE_GREEN_LIGHT) * (L < 80 ? 0.7 : 1);
      for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(MUSCLE_GREEN[k] * shade));
    } else if (spread < 28) {
      // Grey figure and equipment: light fill nearly as it was, shading a little darker, outlines much darker.
      const T = L >= 190 ? L - 4 : L >= 120 ? 100 + (L - 120) * (86 / 70) : L * 0.6;
      const f = T / Math.max(1, L);
      for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round(d[i + k] * f)));
    } else if (L < 120) {
      for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] * 0.75);
    }
  }
}

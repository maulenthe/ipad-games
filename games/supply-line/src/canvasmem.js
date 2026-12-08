// Gesellschafter 09.12. (Eisgang W7 on the iPad: „Etwas ist schiefgelaufen“, not reproducible in Chrome). Safari frees
// the pixels of a dropped canvas only when the garbage collector runs, and above its canvas memory limit getContext()
// gives null. The big layer caches of render.js (terrain and board at 2×, about 40 MB each) free old canvases at once
// and step down to a smaller scale instead of breaking the frame.

/** Frees the pixels of every canvas in a cache ({ scale: canvas }) at once. */
export function freeLayers(layers) {
  for (const c of Object.values(layers)) if (c) { c.width = 0; c.height = 0; }
}

/**
 * The cached layer of `scale` (whole numbers, 1 = smallest), built on demand by build(s). A build without canvas
 * memory gives null: then the next smaller scale. Returns [canvas, scale], or [null, scale] when nothing fits.
 */
export function layerAt(layers, scale, build) {
  for (let s = scale; s >= 1; s--) {
    layers[s] ??= build(s);
    if (layers[s]) return [layers[s], s];
    delete layers[s];
  }
  return [null, scale];
}

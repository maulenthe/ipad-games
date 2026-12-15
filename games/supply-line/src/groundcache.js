// The two ground bitmaps of the renderer (render.js drawGround), view only:
// - Lit terrain (CEO 06.12., Endlos W18): terrain and net light (layer 3: glow, pools, cool tone, grid, dusk – up to 7
//   full-screen layers) as one bitmap at the terrain scale. It is built when the light has looked the same for two
//   frames; while something changes (lamp grows in, shift glides, zoom bucket) the layers are drawn directly.
// - Ground (D3 Leistung, Scheibe 2): table, board and lit terrain as one bitmap of screen size while camera and light
//   rest. Drawn direct, the terrain bitmap is scaled or sits between device pixels after any pan or zoom, and that cost
//   about half of the frame (Eisenkessel W15, 1180 × 820 Retina, Chromium: 21 → 9 ms after a pan, 19 → 6 ms zoomed out).
import { CONFIG } from './config.js';

/**
 * What the ground does this frame. key: this frame's camera + light key ('' = light changes, never cached),
 * prev: the key of the last frame, built: the key the bitmap holds. Pure – tested in ground-cache.test.js.
 * 'blit' = copy the bitmap, 'build' = rested one frame: paint into the bitmap, 'direct' = paint on the screen.
 */
export function groundMode(key, prev, built) {
  if (!key) return 'direct';
  if (key === built) return 'blit';
  return key === prev ? 'build' : 'direct';
}

export function createGroundCache({ ctx, terrainCache, netLight, applyCamera }) {
  let lit = null;
  let litKey = '';
  let litPrev = '';
  let ground = null; // one canvas: a new size replaces its pixels at once (Safari, canvasmem.js)
  let groundKey = '';
  let groundPrev = '';
  let target = null;

  /** Key of the lit terrain while its light stands still ('' while it grows or changes). */
  function litKeyOf(state, scale, now, netView, tool, shift) {
    const sk = CONFIG.perf.litTerrain ? netLight.steadyKey(state, now) : null;
    return sk === null ? '' : `${sk}|${terrainCache.key}|${scale}|${netView}|${tool}|${shift ? `${shift.light}|${shift.dusk}` : ''}`;
  }

  /** Terrain with the network light on c (camera transform set). True when it drew the still lit bitmap. */
  function drawLit(c, state, map, T, scale, now, netView, tool, shift, key) {
    const W = map.cols * T;
    const H = map.rows * T;
    const src = terrainCache.canvas(scale);
    if (!src) return false;
    const steady = key !== '' && key === litPrev;
    litPrev = key;
    if (steady && litKey !== key) {
      lit ??= document.createElement('canvas');
      if (lit.width !== src.width || lit.height !== src.height) { lit.width = src.width; lit.height = src.height; }
      const g = lit.getContext('2d');
      if (g) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
        g.clearRect(0, 0, lit.width, lit.height);
        g.drawImage(src, 0, 0);
        g.setTransform(scale, 0, 0, scale, 0, 0);
        netLight.draw(g, state, T, now, netView, tool, shift);
        // the light stays on the terrain's own shape (blend modes over transparent pixels would paint the board)
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(src, 0, 0);
        g.globalCompositeOperation = 'source-over';
        litKey = key;
      }
    }
    if (steady && litKey === key) {
      c.drawImage(lit, 0, 0, W, H);
      return true;
    }
    c.drawImage(src, 0, 0, W, H);
    netLight.draw(c, state, T, now, netView, tool, shift);
    return false;
  }

  function blit(cam, dpr) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(ground, 0, 0);
    applyCamera(ctx, cam, dpr);
    ctx.imageSmoothingEnabled = true;
  }

  function bitmap() {
    ground ??= document.createElement('canvas');
    if (ground.width !== ctx.canvas.width || ground.height !== ctx.canvas.height) {
      ground.width = ctx.canvas.width;
      ground.height = ctx.canvas.height;
    }
    const g = ground.getContext('2d');
    if (!g) { ground.width = 0; ground.height = 0; ground = null; return null; } // above Safari's canvas memory: direct
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ground.width, ground.height);
    return g;
  }

  /**
   * Starts the ground of this frame. key: camera + light key ('' = not cacheable), lk: the lit key in it.
   * Returns null when the bitmap was copied (done), else the context to paint the ground layers on; then call end().
   */
  function begin(key, lk, cam, dpr) {
    const mode = CONFIG.perf.groundCache ? groundMode(key, groundPrev, groundKey) : 'direct';
    groundPrev = key;
    if (mode === 'blit') { litPrev = lk; blit(cam, dpr); return null; }
    target = mode === 'build' ? bitmap() : null;
    return target ?? ctx;
  }

  /** still: the lit terrain came from its bitmap (the ground may be kept). */
  function end(still, key, cam, dpr) {
    if (!target) return;
    groundKey = still ? key : '';
    target = null;
    blit(cam, dpr);
  }

  return { litKeyOf, drawLit, begin, end };
}

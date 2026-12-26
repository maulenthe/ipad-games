// The painted Europe behind everything. It is drawn once per view into its own canvas, never per frame.
import { CONFIG } from './config.js';

const M = CONFIG.map;
const image = new Image();
image.src = 'assets/atlas.webp';
let ready = false;
const loaded = image.decode().then(() => { ready = true; }, () => { ready = image.naturalWidth > 0; });

/** Draw the part of the painting that `fit` ({ k, ox, oy }) shows. Repeats itself when the picture arrives later. */
export function paint(ctx, { w, h, k, ox, oy }) {
  if (!ready) {
    ctx.fillStyle = '#9fc4b4';
    ctx.fillRect(0, 0, w, h);
    return false;
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, ox, oy, M.w * k, M.h * k);
  return true;
}
export const whenPainted = (f) => { if (!ready) loaded.then(f); };

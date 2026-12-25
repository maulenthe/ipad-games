// Painted pictures. assets/ASSETS.md is the list the image pipeline writes: only files named there are loaded,
// so a missing picture never causes a request (and never a console error). Until then paint.js draws.
const base = new URL('../assets/', import.meta.url);

export async function loadArt(names) {
  let list = '';
  try { list = await (await fetch(new URL('ASSETS.md', base))).text(); } catch { return {}; }
  const art = {};
  await Promise.all(names.filter((n) => list.includes(`\`${n}.png\``)).map((n) => new Promise((done) => {
    const img = new Image();
    img.onload = () => { art[n] = img; done(); };
    img.onerror = done;
    img.src = new URL(`${n}.png`, base).href;
  })));
  return art;
}

/** Cuts a sheet with `n` objects side by side into trimmed canvases. */
export function cutSheet(img, n) {
  const w = Math.floor(img.width / n), h = img.height, out = [];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, i * w, 0, w, h, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 40) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 <= x0 || y1 <= y0) return null; // not a usable sheet: keep the drawn buildings
    const t = document.createElement('canvas'); t.width = x1 - x0; t.height = y1 - y0;
    t.getContext('2d').drawImage(c, -x0, -y0);
    out.push(t);
  }
  return out;
}

// Ink signs of the look „Die Feldkarte“ (ART.md): buildings, towers, enemies, trees and scenery come as plain ink
// drawings (assets/map-land.webp, map-signs.webp, built by assets/build-map.py); the game lays the watercolour of a role
// over them once per colour. Without a browser, or until the pictures are in, sign() returns null and the callers draw
// their old vector shapes.
import { SIGN_LOOK } from './land-theme.js';

export const CELL = 192;
const PER_ROW = 8;
const LAND_NAMES = ['tree', 'treePair', 'treeTall', 'bush', 'pine', 'pinePair', 'snowPine', 'snowPinePair', 'ore', 'coal', 'copper', 'oil',
  'house', 'hut', 'fence', 'cart', 'boulder', 'boat', 'wall', 'woodpile', 'heap', 'snowhut', 'tent', 'sled', 'fishrack', 'cairn', 'snowfence',
  'lighthouse', 'peak', 'loco', 'rose'];
const SIGN_NAMES = ['sawmill', 'mine', 'colliery', 'coppermine', 'pump', 'saline', 'gaswell', 'lab', 'hq',
  'boltshop', 'smelter', 'foundry', 'refinery', 'acidworks', 'flakworks', 'winder', 'powdermill', 'servicehall',
  'runner', 'swarm', 'beetle', 'shield', 'flyer', 'healer', 'airship', 'convoy', 'jammer', 'colossus', 'leviathan', 'saboteur', 'sapper',
  'crossbow', 'mortar', 'flamer', 'tesla', 'flak', 'cannon', 'acidSprayer', 'platform', 'turntable'];
const cells = new Map(); // name -> [atlas, index]
LAND_NAMES.forEach((n, i) => cells.set(n, ['map-land', i]));
SIGN_NAMES.forEach((n, i) => cells.set(n, ['map-signs', i]));

const pictures = new Map(); // name -> image, or null while loading
/** A picture of the look, or null while it loads (or without a browser). */
export function picture(name) {
  if (typeof Image === 'undefined') return null;
  if (!pictures.has(name)) {
    pictures.set(name, null);
    const img = new Image();
    img.onload = () => pictures.set(name, img);
    img.src = new URL(`../assets/${name}.webp`, import.meta.url).href;
  }
  return pictures.get(name);
}

/** Resolves when the named pictures are in, at the latest after `ms` (offline: the game starts with the flat shapes). */
export function whenPictures(names, ms) {
  if (typeof Image === 'undefined') return Promise.resolve();
  return new Promise((done) => {
    const end = performance.now() + ms;
    const look = () => {
      let missing = 0;
      for (const n of names) if (!picture(n)) missing++;
      if (!missing || performance.now() > end) done(); else setTimeout(look, 30);
    };
    look();
  });
}

function canvasOf(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const washed = new Map(); // name -> Map(colour -> { mips } | null)
let scale = 2; // device px per world px of this frame (which mip)
export function setSignScale(k) { scale = k; }

/**
 * One sign in a colour ('' = plain ink on paper; 'a|b' = two washes side by side). mips = 192, 96 and 48 px.
 * Land signs: the wash runs a little over its line. Signs of the game: a paper rim around them, so they stand clear.
 */
export function sign(name, colour = '') {
  let byColour = washed.get(name);
  if (!byColour) washed.set(name, (byColour = new Map()));
  const known = byColour.get(colour);
  if (known) return known;
  const at = cells.get(name);
  const img = at && picture(at[0]);
  if (!img) return null;
  const c = canvasOf(CELL);
  const g = c.getContext('2d');
  const t = canvasOf(CELL); // the wash in the shape of the sign
  const w = t.getContext('2d');
  if (!g || !w) return null;
  const sx = (at[1] % PER_ROW) * CELL;
  const sy = Math.floor(at[1] / PER_ROW) * CELL;
  const put = (ctx, dx = 0, dy = 0) => ctx.drawImage(img, sx, sy, CELL, CELL, dx, dy, CELL, CELL);
  const L = SIGN_LOOK;
  if (at[0] === 'map-signs') { // paper rim
    put(w);
    w.globalCompositeOperation = 'source-in';
    w.fillStyle = L.rim;
    w.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 12; i++) g.drawImage(t, Math.cos((i / 12) * Math.PI * 2) * L.rimW, Math.sin((i / 12) * Math.PI * 2) * L.rimW);
    w.globalCompositeOperation = 'source-over';
    w.clearRect(0, 0, CELL, CELL);
  }
  if (colour) {
    put(w);
    w.globalCompositeOperation = 'source-in';
    const parts = colour.split('|');
    parts.forEach((p, i) => { w.fillStyle = p; if (!i) w.fillRect(0, 0, CELL, CELL); else { w.globalCompositeOperation = 'source-atop'; w.fillRect((CELL * i) / parts.length, 0, CELL, CELL); } });
    if (at[0] === 'map-land') { g.globalAlpha = L.spill; g.drawImage(t, L.spillX, L.spillY); g.globalAlpha = 1; }
    put(g);
    w.globalCompositeOperation = 'destination-out'; // light from the top left: the wash is thin there
    const s = w.createLinearGradient(CELL * 0.2, CELL * 0.1, CELL * 0.8, CELL * 0.9);
    s.addColorStop(0, L.thin);
    s.addColorStop(1, 'transparent');
    w.fillStyle = s;
    w.fillRect(0, 0, CELL, CELL);
    g.globalCompositeOperation = 'multiply';
    g.drawImage(t, 0, 0);
    g.globalCompositeOperation = 'source-over';
  } else put(g);
  const mips = [c];
  for (let i = 1; i < 3; i++) {
    const m = canvasOf(CELL >> i);
    const mg = m.getContext('2d');
    if (!mg) return null;
    mg.imageSmoothingQuality = 'high';
    mg.drawImage(mips[i - 1], 0, 0, m.width, m.height);
    mips.push(m);
  }
  const out = { mips };
  byColour.set(colour, out);
  return out;
}

/** The mip whose cell has at least `px` pixels (0 = full size). */
export function mipFor(px) {
  return px > CELL / 2 ? 0 : px > CELL / 4 ? 1 : 2;
}

/** Draws a sign centred at (x, y), its cell `size` world px wide. False when the pictures are not in yet. */
export function drawSign(ctx, name, colour, x, y, size) {
  const s = sign(name, colour);
  if (!s) return false;
  ctx.drawImage(s.mips[mipFor(size * scale)], x - size / 2, y - size / 2, size, size);
  return true;
}

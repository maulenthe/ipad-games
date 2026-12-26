// NK-138 render-only keep yard: the court grows with the keep (trodden earth, gravel, cobbles, flagstones) and
// banners on its rim wave in the same wind as the grain. The ground is painted once per stage and time of day
// into a small offscreen canvas; dusk cross-fades the day and night picture. Draws only, never changes state.
import { THEME, mix } from './theme.js';
import { rnd } from './landscape.js';
import { windGust } from './village-props.js';

const C = THEME.keep.court;
const TAU = Math.PI * 2;
const EDGE = 40; // points on the ragged rim

/** Rim factor (≈ 1) of the yard of `stage` at angle a: a soft wobble for earth, almost round once paved. Pure. */
export function rimFactor(stage, a) {
  const w = C.wobble[stage];
  return 1 + w * (0.6 * Math.sin(3 * a + 1.3) + 0.4 * Math.sin(7 * a + 0.4));
}

/** What the yard of `stage` is made of. Pure. */
export function courtSurface(stage) {
  return ['earth', 'earth', 'gravel', 'cobbles', 'flagstones'][stage];
}

/** The banners on the rim of a yard with radii rx, ry around (0, cy): [{ x, y, front }] – `front` ones stand before the keep. Pure. */
export function yardBanners(stage, rx, ry, cy) {
  const out = [];
  for (let i = 0; i < C.banners[stage]; i++) {
    const a = C.bannerAt[i] * Math.PI;
    const f = rimFactor(stage, a);
    const y = cy + Math.sin(a) * ry * f;
    out.push({ x: Math.cos(a) * rx * f, y, front: y >= cy, i });
  }
  return out;
}

const pick = (pair, t) => mix(pair[0], pair[1], t);

function rimPath(c, stage, rx, ry, cy, k = 1) {
  c.beginPath();
  for (let i = 0; i <= EDGE; i++) {
    const a = (i / EDGE) * TAU;
    const f = rimFactor(stage, a) * k;
    const x = Math.cos(a) * rx * f; const y = cy + Math.sin(a) * ry * f;
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.closePath();
}

/** Cobbles inside the band k0..k1 of the rim (fractions of the radius), staggered rows. */
function cobbles(c, stage, rx, ry, cy, t, size, k0, k1) {
  const base = pick(C.cobble, t); const light = pick(C.cobbleLight, t);
  const rows = Math.ceil((ry * 2) / (size * 0.8));
  for (let r = 0; r <= rows; r++) {
    const y = cy - ry + r * size * 0.8;
    for (let x = -rx - (r % 2) * size * 0.5; x <= rx; x += size) {
      const dx = x / rx; const dy = (y - cy) / ry;
      const d = Math.hypot(dx, dy) / rimFactor(stage, Math.atan2(dy, dx));
      if (d < k0 || d > k1) continue;
      const j = rnd(r * 31 + x, 7);
      c.fillStyle = j > 0.55 ? light : base;
      c.beginPath(); c.roundRect(x + 0.6, y + 0.6, size - 1.4 - j, size * 0.8 - 1.4, 2); c.fill();
    }
  }
}

/** The fence round the yard before the castle fills it: posts and rails, open where a road leads in. */
function yardFence(c, stage, rx, ry, cy, t, roads) {
  const n = 46;
  const open = (a) => roads.some(r => Math.abs(Math.atan2(Math.sin(a - r), Math.cos(a - r))) < 0.2);
  const at = (i) => { const a = i / n * TAU; const f = rimFactor(stage, a) * 0.98; return [Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f, a]; };
  for (let i = 0; i < n; i++) {
    const [x0, y0, a0] = at(i); const [x1, y1, a1] = at(i + 1);
    if (open(a0)) continue;
    if (!open(a1)) {
      for (const [w, k] of [[3, C.poleWood], [1.6, C.fence]]) {
        c.strokeStyle = pick(k, t); c.lineWidth = w;
        for (const h of [4, 8]) { c.beginPath(); c.moveTo(x0, y0 - h); c.lineTo(x1, y1 - h); c.stroke(); }
      }
    }
    c.fillStyle = pick(C.poleWood, t); c.fillRect(x0 - 1.8, y0 - 11, 3.6, 12);
    c.fillStyle = pick(C.fence, t); c.fillRect(x0 - 1.1, y0 - 10.4, 1.5, 10);
  }
}

/** Building material waiting for the next stage: cut stones on the left, beams on the right (none at the Festung). */
function yardStores(c, stage, rx, ry, cy, t) {
  if (stage > 3) return;
  const sx = -rx * 0.72; const sy = cy + ry * 0.2;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) {
    const x = sx + i * 9 + r * 4.5; const y = sy - r * 6;
    c.fillStyle = pick(C.curbDark, t); c.fillRect(x, y, 8.4, 6.4);
    c.fillStyle = pick(i % 2 ? C.curb : C.curbLight, t); c.fillRect(x + 0.4, y + 0.3, 7.6, 3.6);
  }
  const bx = rx * 0.5; const by = cy + ry * 0.24;
  for (let i = 0; i < 5; i++) {
    const y = by - (i > 2 ? 5 : 0) + (i % 3) * 4 + (i > 2 ? 1.5 : 0);
    c.fillStyle = pick(C.poleWood, t); c.fillRect(bx + (i > 2 ? 3 : 0), y - 1, 32, 4.4);
    c.fillStyle = pick(C.fence, t); c.fillRect(bx + (i > 2 ? 3 : 0), y - 1, 32, 1.8);
  }
}

/** Paints the yard ground of `stage` for night factor t (0 or 1) into a canvas; returns { cv, x, y, w, h } in world px. */
function paintCourt(stage, rx, ry, cy, t, roads) {
  const pad = 16;
  const w = 2 * (rx + pad); const h = 2 * (ry + pad);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * C.scale); cv.height = Math.ceil(h * C.scale);
  const c = cv.getContext('2d');
  c.setTransform(C.scale, 0, 0, C.scale, (rx + pad) * C.scale, (ry + pad - cy) * C.scale);
  const surface = courtSurface(stage);
  // Soft drop at the rim so the court sits in the meadow instead of on it.
  c.fillStyle = pick(C.earthDark, t);
  c.globalAlpha = 0.45; rimPath(c, stage, rx + 1.5, ry + 2.5, cy + 1.5); c.fill(); c.globalAlpha = 1;
  rimPath(c, stage, rx, ry, cy);
  c.fillStyle = pick(surface === 'earth' ? C.earth : surface === 'gravel' ? C.gravel : C.mortar, t);
  c.fill();
  c.save(); rimPath(c, stage, rx, ry, cy); c.clip();
  if (surface === 'earth') {
    // Trodden patches and straw.
    c.fillStyle = pick(C.earthDark, t);
    for (let i = 0; i < 22; i++) {
      c.globalAlpha = 0.35;
      c.beginPath(); c.ellipse((rnd(i, 1) - 0.5) * rx * 1.6, cy + (rnd(i, 2) - 0.5) * ry * 1.4, 6 + rnd(i, 3) * 12, 3 + rnd(i, 4) * 5, 0, 0, TAU); c.fill();
    }
    c.globalAlpha = 1; c.strokeStyle = pick(C.straw, t); c.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const x = (rnd(i, 5) - 0.5) * rx * 1.8; const y = cy + (rnd(i, 6) - 0.5) * ry * 1.7; const a = rnd(i, 7) * Math.PI;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 2); c.stroke();
    }
  } else if (surface === 'gravel') {
    for (let i = 0; i < 420; i++) {
      const x = (rnd(i, 8) - 0.5) * rx * 2; const y = cy + (rnd(i, 9) - 0.5) * ry * 2;
      c.fillStyle = pick(rnd(i, 10) > 0.5 ? C.pebble : C.pebbleLight, t);
      c.beginPath(); c.ellipse(x, y, 1.2 + rnd(i, 11) * 1.4, 0.9 + rnd(i, 12), 0, 0, TAU); c.fill();
    }
  } else if (surface === 'cobbles') {
    cobbles(c, stage, rx, ry, cy, t, C.cobbleSize[0], 0, 1.05);
  } else {
    // Flagstones in the middle, a cobbled band at the edge.
    const fw = 17; const fh = 11;
    for (let r = 0; r * fh <= ry * 2; r++) {
      const y = cy - ry + r * fh;
      for (let x = -rx - (r % 2) * fw * 0.5; x <= rx; x += fw) {
        c.fillStyle = pick(rnd(r * 17 + x, 13) > 0.6 ? C.cobbleLight : C.flag, t);
        c.fillRect(x + 0.8, y + 0.8, fw - 1.6, fh - 1.6);
      }
    }
    c.fillStyle = pick(C.mortar, t);
    c.beginPath(); // band between 0.78 and the rim (outer loop forward, inner loop back), then cobbles on it
    for (const k of [1, 0.78]) {
      for (let i = 0; i <= EDGE; i++) {
        const a = (k === 1 ? i : EDGE - i) / EDGE * TAU; const f = rimFactor(stage, a) * k;
        const x = Math.cos(a) * rx * f; const y = cy + Math.sin(a) * ry * f;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.closePath();
    }
    c.fill();
    cobbles(c, stage, rx, ry, cy, t, C.cobbleSize[1], 0.8, 1.05);
  }
  c.restore();
  if (stage >= 3) {
    // Curb: a ring of cut stones with a dark lower side and a light top.
    const n = Math.round((Math.PI * (rx + ry)) / 9);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU; const f = rimFactor(stage, a);
      const x = Math.cos(a) * rx * f; const y = cy + Math.sin(a) * ry * f;
      c.save(); c.translate(x, y); c.rotate(Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx));
      c.fillStyle = pick(C.curbDark, t); c.fillRect(-4, -1.5, 8, 5);
      c.fillStyle = pick(i % 3 ? C.curb : C.curbLight, t); c.fillRect(-4, -2.5, 7.4, 3.6);
      c.restore();
    }
  } else {
    // Grass tufts grow over the edge of an earth or gravel yard.
    c.strokeStyle = pick(C.tuft, t); c.lineWidth = 1.4; c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const a = rnd(i, 14) * TAU; const f = rimFactor(stage, a) * (0.97 + rnd(i, 15) * 0.06);
      const x = Math.cos(a) * rx * f; const y = cy + Math.sin(a) * ry * f;
      for (const d of [-2.2, 0, 2.2]) { c.beginPath(); c.moveTo(x + d * 0.6, y); c.lineTo(x + d, y - 3 - Math.abs(d)); c.stroke(); }
    }
  }
  if (stage < 3) yardFence(c, stage, rx, ry, cy, t, roads);
  yardStores(c, stage, rx, ry, cy, t);
  return { cv, x: -rx - pad, y: cy - ry - pad, w, h };
}

/** Draws the yard ground; `rx`, `ry` = radii, `cy` = centre below the keep, `blend` = night factor. Caches per stage. */
export function createYardPainter() {
  const cache = new Map();
  const court = (stage, rx, ry, cy, t, paths) => {
    const key = `${stage}|${t}|${paths[0].name}`;
    let img = cache.get(key);
    if (!img) { img = paintCourt(stage, rx, ry, cy, t, paths.map(({ pts }) => Math.atan2(pts.at(-2).y / ry, pts.at(-2).x / rx))); cache.set(key, img); }
    return img;
  };
  let colorT = -1; const cloth = [[], []]; let pole = ''; let finial = ''; let hem = '';

  function drawGround(ctx, stage, rx, ry, cy, blend, paths) {
    for (const t of [0, 1]) {
      const a = t ? blend : 1;
      if (a <= 0.01 || (!t && blend >= 0.99)) continue;
      const img = court(stage, rx, ry, cy, t, paths);
      ctx.globalAlpha = a;
      ctx.drawImage(img.cv, img.x, img.y, img.w, img.h);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(ctx, b, now, blend) {
    const t = Math.round(blend * 50) / 50;
    if (t !== colorT) {
      colorT = t;
      C.colors.forEach((pair, i) => { cloth[i] = pick(pair, t); });
      pole = pick(C.poleWood, t); finial = pick(C.finial, t); hem = pick(C.hem, t);
    }
    const top = b.y - C.pole;
    ctx.strokeStyle = pole; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, top - 2); ctx.stroke();
    ctx.fillStyle = finial; ctx.beginPath(); ctx.arc(b.x, top - 3, 2, 0, TAU); ctx.fill();
    // Swallow-tailed cloth, flying with the wind (east); it waves more in a gust, hangs still under reduced motion.
    const [w, h] = C.cloth;
    const gust = windGust(now);
    const k = gust > 0 ? 0.4 + gust / THEME.village.wind.bend : 0;
    const wave = Math.sin(now * C.waveSpeed + b.i * 1.7) * C.wave * k;
    const x0 = b.x + 1; const x1 = x0 + w * (0.82 + 0.18 * Math.min(1, k)); const y0 = top;
    ctx.fillStyle = cloth[b.i % cloth.length];
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 - wave, x1, y0 + wave * 0.6);
    ctx.lineTo(x1 - w * 0.28, y0 + h / 2 + wave * 0.4);
    ctx.lineTo(x1, y0 + h + wave * 0.6);
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 + h - wave, x0, y0 + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hem; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0 + 2.4); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 2.4 - wave, x1 - 2, y0 + 2.4 + wave * 0.6); ctx.stroke();
  }

  return { drawGround, drawBanner };
}

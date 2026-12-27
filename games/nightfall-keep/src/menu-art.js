import { THEME, alpha, blendPalette } from './theme.js';
import { loadSprite, drawSprite } from './sprites.js';
import { CONFIG } from './config.js';
import { paintLandscape } from './landscape.js';

const thumbs = {};

/** A small painted view of a campaign map: its own ground, roads and the keep in the middle (painted once). */
export function mapThumb(id, locked) {
  const canvas = thumbs[id] ??= paintThumb(id, 560, 280);
  canvas.className = 'map-thumb' + (locked ? ' locked' : '');
  return canvas;
}

function paintThumb(id, w, h) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const T = CONFIG.campaigns[id].terrain;
  const scale = w / (T.buildRadius * 4.4);
  const b = { x: -w / 2 / scale, y: -h / 2 / scale, w: w / scale, h: h / scale };
  ctx.setTransform(scale, 0, 0, scale, w / 2, h / 2);
  const state = { paths: T.roads.map(r => ({ pts: r.pts.map(([x, y]) => ({ x, y })) })) };
  paintLandscape(ctx, state, T, b, 0, blendPalette(0));
  const keep = loadSprite('keep-stage-4');
  const drawKeep = () => drawSprite(ctx, keep, 0, -30, 240);
  if (!drawKeep()) keep.addEventListener('load', drawKeep, { once: true });
  return canvas;
}

export function menuArt(outcome, { castleName = 'keep-stage-4', showRealm = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'home-art';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 880;
  canvas.height = 360;
  const castle = loadSprite(castleName);
  const diorama = showRealm && castle ? loadSprite('menu-diorama') : null;
  const paint = () => paintMenu(canvas, outcome, castle, diorama);
  for (const image of [castle, diorama]) {
    if (image && !image.naturalWidth) image.addEventListener('load', paint, { once: true });
  }
  paint();
  return canvas;
}

function paintMenu(canvas, outcome, castle, diorama) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const { night, day, accent } = THEME;
  const dawn = outcome === 'won';
  const landscape = dawn ? day : night;
  const sky = ctx.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, dawn ? day.road : night.bg);
  sky.addColorStop(1, dawn ? accent.light : night.nightHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 440, 180);

  ctx.fillStyle = accent.light;
  ctx.beginPath(); ctx.arc(333, 42, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = alpha(day.slot, 0.65);
  for (let i = 0; i < (dawn ? 0 : 24); i++) {
    const x = 16 + (i * 89) % 405;
    const y = 9 + (i * 23) % 65;
    if (Math.hypot(x - 333, y - 42) > 25) ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = landscape.grassLight;
  ctx.beginPath();
  ctx.moveTo(0, 114);
  ctx.bezierCurveTo(90, 33, 142, 108, 218, 108);
  ctx.bezierCurveTo(285, 108, 347, 61, 440, 104);
  ctx.lineTo(440, 180); ctx.lineTo(0, 180); ctx.fill();
  ctx.fillStyle = landscape.grassEdge;
  ctx.beginPath();
  ctx.moveTo(0, 146);
  ctx.bezierCurveTo(63, 95, 170, 117, 222, 137);
  ctx.bezierCurveTo(303, 165, 365, 106, 440, 111);
  ctx.lineTo(440, 180); ctx.lineTo(0, 180); ctx.fill();

  ctx.strokeStyle = landscape.road;
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(219, 143); ctx.quadraticCurveTo(222, 162, 270, 183); ctx.stroke();

  for (const [x, y, h] of [[54, 148, 31], [83, 143, 23], [119, 151, 19], [357, 146, 27], [380, 143, 34], [405, 150, 23]]) {
    ctx.fillStyle = night.shadow;
    ctx.fillRect(x - 2, y - 9, 4, 10);
    ctx.fillStyle = dawn ? accent.forest : accent.nightTree;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.4, y - 7);
    ctx.lineTo(x - h * 0.4, y - 7); ctx.closePath(); ctx.fill();
  }

  if (diorama?.naturalWidth) {
    const height = 162;
    const width = height * diorama.naturalWidth / diorama.naturalHeight;
    ctx.drawImage(diorama, (440 - width) / 2, (180 - height) / 2, width, height);
    return;
  }
  if (castle?.naturalWidth) {
    // At the end of a game the picture is a low strip (style.css .end-art shows its middle): the whole keep fits into it.
    const size = outcome ? 108 : 178, top = outcome ? 36 : -3;
    // A fallen keep stands dark, its windows out.
    if (outcome !== 'lost') { ctx.drawImage(castle, 216 - size / 2, top, size, size); return; }
    const dark = document.createElement('canvas'); dark.width = dark.height = 356;
    const d = dark.getContext('2d');
    d.drawImage(castle, 0, 0, 356, 356);
    d.globalCompositeOperation = 'source-atop'; d.fillStyle = alpha(night.bg, 0.72); d.fillRect(0, 0, 356, 356);
    ctx.drawImage(dark, 216 - size / 2, top, size, size);
    return;
  }
  ctx.fillStyle = night.stone;
  ctx.fillRect(173, 94, 88, 51);
  for (const [x, y, w] of [[174, 82, 25], [260, 82, 25], [217, 66, 34]]) {
    ctx.fillStyle = day.stone;
    ctx.fillRect(x - w / 2, y, w, 142 - y);
    ctx.fillStyle = day.roof;
    ctx.beginPath(); ctx.moveTo(x - w * 0.62, y + 3);
    ctx.lineTo(x, y - w); ctx.lineTo(x + w * 0.62, y + 3); ctx.fill();
    ctx.fillStyle = outcome === 'lost' ? night.shadow : accent.light;
    ctx.beginPath(); ctx.roundRect(x - 3, y + 12, 6, 12, 3); ctx.fill();
  }
  ctx.fillStyle = accent.woodDark;
  ctx.beginPath(); ctx.roundRect(207, 122, 20, 23, [10, 10, 0, 0]); ctx.fill();
}

/** The app icon: the stone keep on its hill under the moon, in the colours of the night. Square, no transparency. */
export function drawAppIcon(canvas, castle = loadSprite('keep-stage-4')) {
  const s = canvas.width, c = canvas.getContext('2d');
  const { night, accent } = THEME;
  const sky = c.createLinearGradient(0, 0, 0, s);
  sky.addColorStop(0, night.bg); sky.addColorStop(0.75, night.nightHorizon);
  c.fillStyle = sky; c.fillRect(0, 0, s, s);
  c.fillStyle = alpha(accent.light, 0.18); c.beginPath(); c.arc(s * 0.72, s * 0.24, s * 0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = accent.light; c.beginPath(); c.arc(s * 0.72, s * 0.24, s * 0.13, 0, Math.PI * 2); c.fill();
  c.fillStyle = alpha(THEME.day.slot, 0.7);
  for (let i = 0; i < 14; i++) { const x = (0.08 + (i * 0.173) % 0.84) * s, y = (0.06 + (i * 0.097) % 0.34) * s; if (Math.hypot(x - s * 0.72, y - s * 0.24) > s * 0.22) c.fillRect(x, y, s * 0.008, s * 0.008); }
  c.fillStyle = night.grassLight; c.beginPath(); c.ellipse(s * 0.5, s * 1.08, s * 0.8, s * 0.36, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = night.grass; c.beginPath(); c.ellipse(s * 0.2, s * 1.14, s * 0.6, s * 0.3, 0, 0, Math.PI * 2); c.fill();
  const lit = c.createRadialGradient(s * 0.5, s * 0.8, 0, s * 0.5, s * 0.8, s * 0.46);
  lit.addColorStop(0, alpha(accent.light, 0.4)); lit.addColorStop(1, alpha(accent.light, 0));
  c.fillStyle = lit; c.fillRect(0, 0, s, s);
  if (castle.naturalWidth) c.drawImage(castle, s * 0.11, s * 0.17, s * 0.78, s * 0.78);
}

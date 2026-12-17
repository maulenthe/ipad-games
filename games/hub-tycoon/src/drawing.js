import { THEME } from './theme.js';
import { drawSprite } from './sprites.js';

const K = THEME.color;
const TAU = Math.PI * 2;
const AREA = THEME.cityArea;

/**
 * House blocks of a town area as screen-px offsets from the city centre: 2 + 2 × size blocks (+1 by hash, at most 8),
 * on a street grid, nearest the centre first. Fixed per city: the same id gives the same plan (Art 17.12.).
 */
export function cityBlocks(id, size) {
  let seed = 2166136261;
  for (const ch of id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const { blockGrid: g, blockMin, blockMax, blockInner } = AREA;
  const radius = AREA.diameter[size] / 2;
  const reach = radius - blockMax; // a block never touches the edge of the area
  const inner = radius * blockInner; // keep the city symbol free
  const cells = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const d = Math.hypot(i * g, j * g);
    if (d >= inner && d <= reach) cells.push({ i, j, order: d + random() * g });
  }
  cells.sort((a, b) => a.order - b.order);
  const count = Math.min(8, 2 + 2 * size + (random() < 0.5 ? 1 : 0), cells.length);
  return cells.slice(0, count).map(({ i, j }) => {
    const w = blockMin + random() * (blockMax - blockMin);
    const h = blockMin + random() * (blockMax - blockMin);
    return { x: i * g - w / 2, y: j * g - h / 2, w, h };
  });
}

export function disk(ctx, x, y, radius, fill, stroke, width) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function colorWash(ctx, x0, y0, x1, y1, light, shade) {
  const wash = ctx.createLinearGradient(x0, y0, x1, y1);
  wash.addColorStop(0, light);
  wash.addColorStop(1, shade);
  return wash;
}

export function drawPlaneSymbol(ctx, size, color, strokeWidth) {
  ctx.beginPath();
  ctx.moveTo(size * 1.3, 0);
  ctx.lineTo(-size * 0.85, size * 0.8);
  ctx.lineTo(-size * 0.45, 0);
  ctx.lineTo(-size * 0.85, -size * 0.8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = K.white;
  ctx.stroke();
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Text sizes of the free places in scene units (the picture shows at about 1:1, so as large as the panel text). */
const PLACE_TEXT = { label: 16, note: 15, strip: 15 };

/** `text` in one line, or split at the space that keeps both lines shortest. */
function fitLines(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return [text];
  let best = [text];
  let bestWidth = Infinity;
  for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) {
    const pair = [text.slice(0, i), text.slice(i + 1)];
    const w = Math.max(...pair.map(line => ctx.measureText(line).width));
    if (w < bestWidth) { best = pair; bestWidth = w; }
  }
  return best;
}

/**
 * A part the player has not built yet: its dashed outline, its name and what it still needs.
 * The place that comes next is tinted blue, so the free places read like a progress bar.
 */
function planned(ctx, [x, y, w, h], label, note, next) {
  ctx.save();
  roundedRect(ctx, x, y, w, h, 4);
  if (next) {
    ctx.fillStyle = K.hintBg;
    ctx.fill();
  }
  ctx.setLineDash(THEME.line.plannedDash);
  ctx.lineWidth = next ? 2 : 1.5;
  ctx.strokeStyle = next ? K.accent : K.preview;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = x + w / 2;
  const cy = y + h / 2;
  const soft = next ? K.accent : K.inkSoft;
  if (h < 20) { // a runway strip: one line
    ctx.fillStyle = soft;
    ctx.font = `600 ${PLACE_TEXT.strip}px ${THEME.font}`;
    if (label) ctx.fillText([label, note].filter(Boolean).join(' · '), cx, cy + 0.5, w - 4);
  } else {
    ctx.font = `600 ${PLACE_TEXT.note}px ${THEME.font}`;
    const lines = note ? fitLines(ctx, note, w - 6) : [];
    const step = PLACE_TEXT.note + 2;
    let ty = cy - (lines.length * step) / 2;
    ctx.fillStyle = note ? K.ink : soft;
    ctx.font = `700 ${PLACE_TEXT.label}px ${THEME.font}`;
    ctx.fillText(label, cx, ty, w - 6);
    ctx.fillStyle = soft;
    ctx.font = `600 ${PLACE_TEXT.note}px ${THEME.font}`;
    for (const line of lines) ctx.fillText(line, cx, (ty += step), w - 6);
  }
  ctx.restore();
}

/** Where a free place stands in the picture ([x, y, w, h] in scene units), so a tap can find it. */
export function placeRect(scene, part) {
  if (part === 'hub') return [156, 28, 70, 64];
  if (part === 'marketing') return [230, 28, 72, 64];
  return [34, 120 + scene.runway * 16, 252, 15];
}

/** The free place under the scene point (x, y), or null. A runway strip takes a finger-wide margin. */
export function placeAt(scene, x, y) {
  return Object.keys(scene.notes ?? {}).find((part) => {
    const [px, py, w, h] = placeRect(scene, part);
    const margin = part === 'runway' ? 6 : 0;
    return x >= px && x <= px + w && y >= py - margin && y <= py + h + margin;
  }) ?? null;
}

function block(ctx, x, y, w, h, fill) {
  roundedRect(ctx, x, y, w, h, 3);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = K.ink;
  ctx.stroke();
}

/**
 * The whole airport of one city on a plate (AIRPORT_SCENE units), every part at a fixed place:
 * terminal and hub tower at the back, city advertising on the right, runways in front.
 * `art.terminal` is the terminal image or null (then a block drawn to the level's size).
 * `fade` names the part that was just built and its opacity (0–1).
 */
export const AIRPORT_SCENE = { width: 320, height: 184 };
const TERMINAL_X = 92; // left of centre, so hub and advertising places have room for readable text
export function drawAirportScene(ctx, scene, art = {}, fade = { part: null, alpha: 1 }) {
  const alphaOf = (part) => fade.part === part ? fade.alpha : 1;
  const notes = scene.notes ?? {};
  ctx.save();
  // Plate: grass rim, concrete, one yellow taxiway that joins the terminal to the runways.
  roundedRect(ctx, 6, 6, 308, 172, 24);
  ctx.fillStyle = K.grass;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = K.ink;
  ctx.stroke();
  roundedRect(ctx, 16, 14, 288, 156, 18);
  ctx.fillStyle = K.concrete;
  ctx.fill();
  ctx.strokeStyle = K.taxiway;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 112);
  ctx.lineTo(290, 112);
  ctx.moveTo(TERMINAL_X, 98);
  ctx.lineTo(TERMINAL_X, 112);
  ctx.stroke();

  // Terminal: always there, it grows with each level.
  ctx.globalAlpha = alphaOf('terminal');
  if (!(scene.terminal > 0 && art.terminal && drawSprite(ctx, art.terminal, TERMINAL_X, 58, 124))) {
    const w = 46 + scene.terminal * 22;
    block(ctx, TERMINAL_X - w / 2, 62 - 14 - scene.terminal * 4, w, 28 + scene.terminal * 8, K.white);
    ctx.fillStyle = K.accent;
    ctx.fillRect(TERMINAL_X - w / 2 + 6, 70 - scene.terminal * 4, w - 12, 8);
  }

  // Hub tower: the sign that the whole network changes planes here.
  ctx.globalAlpha = alphaOf('hub');
  if (scene.hub) {
    block(ctx, 188, 42, 12, 50, K.white);
    block(ctx, 180, 28, 28, 16, K.ink);
    ctx.fillStyle = K.accent;
    ctx.fillRect(184, 33, 20, 5);
    ctx.beginPath();
    ctx.moveTo(194, 28);
    ctx.lineTo(194, 14);
    ctx.lineTo(208, 19);
    ctx.lineTo(194, 23);
    ctx.fill();
  } else planned(ctx, placeRect(scene, 'hub'), 'Hub', notes.hub, scene.next === 'hub');

  // City advertising: a billboard with rising bars.
  ctx.globalAlpha = alphaOf('marketing');
  if (scene.marketing > 0) {
    ctx.fillStyle = K.ink;
    ctx.fillRect(254, 70, 3, 22);
    ctx.fillRect(285, 70, 3, 22);
    block(ctx, 242, 44, 58, 30, K.white);
    ctx.fillStyle = K.accent;
    for (let i = 0; i < 3; i++) ctx.fillRect(257 + i * 11, 66 - (i + 1) * 6, 7, (i + 1) * 6);
  } else planned(ctx, placeRect(scene, 'marketing'), 'Werbung', notes.marketing, scene.next === 'marketing');

  // Runways: one strip per level, the free places as outlines.
  for (let i = 0; i < scene.runwayMax; i++) {
    const y = 122 + i * 16;
    if (i > scene.runway) { planned(ctx, [34, y - 2, 252, 15]); continue; }
    if (i === scene.runway) { planned(ctx, placeRect(scene, 'runway'), 'Startbahn', notes.runway, scene.next === 'runway'); continue; }
    ctx.globalAlpha = i === scene.runway - 1 ? alphaOf('runway') : 1;
    roundedRect(ctx, 34, y, 252, 11, 3);
    ctx.fillStyle = K.ink;
    ctx.fill();
    ctx.fillStyle = K.runwayMark;
    for (let s = 0; s < 3; s++) ctx.fillRect(40, y + 2 + s * 3, 8, 1.5);
    for (let x = 60; x < 272; x += 18) ctx.fillRect(x, y + 5, 9, 1.5);
  }
  ctx.restore();
}

export function drawAirportFacilities(ctx, x, y, r, upgrades, px) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(px, px);
  const radius = r / px;

  disk(ctx, 1.5, 2.5, radius + 1.5, K.airportShadow);
  if (upgrades.runway > 0) {
    const reach = radius + 4 + upgrades.runway * 6;
    ctx.save();
    ctx.rotate(-0.52);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-reach, 0);
    ctx.lineTo(reach, 0);
    ctx.strokeStyle = K.runway;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = K.runwayMark;
    ctx.lineWidth = 1.2;
    ctx.setLineDash(THEME.line.runwayDash);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

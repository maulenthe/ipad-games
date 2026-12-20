// ART I1 „Silhouette je Rolle“ and I2 „Kettenfarbe“ (Art 05.12.): processing buildings are a low hall with a saw-tooth
// roof whose teeth carry the colour of the chain they serve (like a line in Mini Metro); towers carry the same colour
// as a dot on the socket. A building that serves several chains splits the colour (at most 3 parts). Only chains the
// map offers count. A factory that stands still (light out, C3) shows its colour at idleA.
// Pure part (chainsOf, toothChains, hallKind) is tested; drawHall / drawChainDot draw into the box (x, y, s).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { towerAccess } from './sim/tech.js';

const H = THEME.role.hall;
const TAU = Math.PI * 2;

/** ART I2: the chain letter of every tower. */
export const CHAIN_OF_TOWER = { crossbow: 'A', mortar: 'B', flamer: 'C', tesla: 'D', acidSprayer: 'E', flak: 'F', cannon: 'G' };
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/** Processing buildings drawn as a hall (ART I1 „Verarbeitung“). */
export const HALLS = new Set(['boltshop', 'smelter', 'foundry', 'refinery', 'acidworks', 'flakworks', 'winder', 'powdermill']);

export function hallKind(type) {
  return HALLS.has(type);
}

const cache = new Map(); // `${mapId}|${type}` -> letters

/**
 * Chains a building serves (pure): its tower letter, or every tower its goods reach downstream (A–F order, at most 3).
 * mapId null = every chain (build-bar icons); otherwise only the chains this map offers (towerAccess ≠ 'none').
 */
export function chainsOf(mapId, type) {
  const key = `${mapId}|${type}`;
  let out = cache.get(key);
  if (out) return out;
  const B = CONFIG.buildings;
  const found = new Set();
  const seen = new Set();
  const walk = (t) => {
    if (seen.has(t)) return;
    seen.add(t);
    const d = B[t];
    if (!d) return;
    if (CHAIN_OF_TOWER[t]) { found.add(t); return; }
    for (const g of Object.keys(d.recipe?.out ?? {})) {
      for (const [u, e] of Object.entries(B)) {
        if (e.tower?.ammo === g || (e.recipe?.in && g in e.recipe.in)) walk(u);
      }
    }
  };
  walk(type);
  const probe = mapId ? { mapId, tech: [] } : null;
  out = LETTERS.filter((l) => {
    const tower = Object.keys(CHAIN_OF_TOWER).find((k) => CHAIN_OF_TOWER[k] === l);
    return found.has(tower) && (!probe || !CONFIG.maps[mapId] || towerAccess(probe, tower) !== 'none');
  }).slice(0, 3);
  cache.set(key, out);
  return out;
}

/** The chain of each of the 3 roof teeth: 1 chain → all, 2 → teeth 1–2 and 3, 3 → one each (ART I2 Schmelze). */
export function toothChains(chains) {
  if (!chains.length) return [null, null, null];
  if (chains.length === 1) return [chains[0], chains[0], chains[0]];
  if (chains.length === 2) return [chains[0], chains[0], chains[1]];
  return chains.slice(0, 3);
}

/** Box of the hall body in tiles relative to the building box: { x, y, w, h } (y = top of the body, no roof). */
export function hallBody() {
  return { x: (1 - H.w) / 2, y: 1 - H.h, w: H.w, h: H.h };
}

/** Spots for factoryglow.js: light on the feature, smoke from the chimney top (fractions of the box). */
export const HALL_SPOTS = {
  light: [0.5, 1 - H.h + H.h * 0.5],
  smoke: [(1 + H.w) / 2 - H.chimneyW / 2, 1 - H.h - H.tooth],
};

/**
 * Draws a hall with its roof teeth in the chain colours (letters, see chainsOf), lit = the factory works (else the
 * colour sinks to idleA), edge = A2 edge light colour or null, feature(ctx, fx, fy, r) draws the front symbol.
 */
export function drawHall(ctx, x, y, s, chains, lit, edge, feature, way = null, mat = null) {
  // Probe „Werk mit Weiche“ (ART S4): Tempo grows wider (more roof teeth), Sparwerk higher (chimney with copper bands).
  const W = THEME.role.factoryWay;
  const wide = way?.branch === 0 ? way.tier : 0;
  const high = way?.branch === 1 ? way.tier : 0;
  const hw = H.w + W.wider * wide;
  const bx = x + s * (1 - hw) / 2;
  const bw = s * hw;
  const top = y + s * (1 - H.h);
  const n = 3 + wide;
  const tw = bw / n;
  const th = s * H.tooth;
  const a0 = ctx.globalAlpha;
  // roof teeth: slope rising to the right, steep side right (the glass faces), dark backing first
  const three = toothChains(chains);
  const teeth = Array.from({ length: n }, (_, i) => three[Math.min(2, Math.floor((i * 3) / n))]);
  for (let i = 0; i < n; i++) {
    const x0 = bx + tw * i;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x0 + tw, top - th);
    ctx.lineTo(x0 + tw, top);
    ctx.closePath();
    ctx.fillStyle = H.roof;
    ctx.fill();
    const l = teeth[i];
    if (l) {
      ctx.globalAlpha = a0 * (lit ? H.chainA : H.idleA);
      ctx.fillStyle = THEME.chain[l];
      ctx.fill();
      ctx.globalAlpha = a0;
    }
    ctx.strokeStyle = THEME.outline; ctx.lineWidth = 1; ctx.stroke(); // crisp tooth edge at zoom 1
  }
  // body
  ctx.beginPath();
  const br = Math.max(1, s * 0.04);
  ctx.roundRect(bx, top, bw, s * H.h, br);
  ctx.fillStyle = mat ? mat.roof : H.body;
  ctx.fill();
  // ART X1: by day (mat = THEME.role.day.hall) a brick wall strip at the bottom and a roof edge at roof +14 L*
  const wh = mat ? s * THEME.role.day.wall : 0;
  if (mat) {
    ctx.beginPath(); ctx.roundRect(bx, y + s - wh, bw, wh, [0, 0, br, br]);
    ctx.fillStyle = mat.wall; ctx.fill();
    ctx.beginPath(); ctx.roundRect(bx, top, bw, s * H.h, br);
  }
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = Math.max(1, THEME.lineWidth * (bw / 40));
  ctx.stroke();
  if (edge) {
    ctx.beginPath();
    ctx.moveTo(bx + 1, y + s - 2 - wh); ctx.lineTo(bx + 1, top + 1); ctx.lineTo(bx + bw - 2, top + 1);
    ctx.strokeStyle = mat ? liftL(mat.roof, THEME.role.day.edge) : edge; ctx.lineWidth = 1; ctx.stroke();
  }
  // chimney at the right corner (top at the roof ridge, so the hall stays ≤ 0.76 high)
  const ch = s * (H.chimneyH + W.higher * high);
  const cy = top - th - s * W.higher * high;
  ctx.fillStyle = THEME.steelDark;
  ctx.fillRect(bx + bw - s * H.chimneyW, cy, s * H.chimneyW, ch);
  ctx.strokeStyle = THEME.outline; ctx.lineWidth = 1;
  ctx.strokeRect(bx + bw - s * H.chimneyW, cy, s * H.chimneyW, ch);
  for (let k = 0; k < high; k++) { // one copper band per Sparwerk stage
    ctx.fillStyle = THEME.copper;
    ctx.fillRect(bx + bw - s * H.chimneyW, cy + s * W.band * (1 + 2 * k), s * H.chimneyW, Math.max(1, s * W.band));
  }
  // the feature on the front
  feature(ctx, x + s * HALL_SPOTS.light[0], y + s * HALL_SPOTS.light[1], s * H.feature / 2);
}

/** ART I2: chain dot Ø 0.12 on the socket rim, bottom left, 1 px outline. */
export function drawChainDot(ctx, cx, cy, s, letter) {
  const D = THEME.role.dot;
  if (!letter) return;
  const a = (3 * Math.PI) / 4;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * D.at * s, cy + Math.sin(a) * D.at * s, D.r * s, 0, TAU);
  ctx.fillStyle = THEME.chain[letter];
  ctx.fill();
  ctx.strokeStyle = D.rim; ctx.lineWidth = 1; ctx.stroke();
}

// ---------- front features (brass, Ø ≤ 0.34; fx, fy = centre, r = half the size) ----------
const B = () => THEME.brass;

function anvil(ctx, fx, fy, r) {
  ctx.fillStyle = B();
  ctx.beginPath();
  ctx.moveTo(fx - r, fy - r * 0.5);
  ctx.lineTo(fx + r, fy - r * 0.5);
  ctx.lineTo(fx + r * 0.6, fy - r * 0.1);
  ctx.lineTo(fx + r * 0.25, fy - r * 0.1);
  ctx.lineTo(fx + r * 0.25, fy + r * 0.3);
  ctx.lineTo(fx + r * 0.6, fy + r * 0.6);
  ctx.lineTo(fx - r * 0.6, fy + r * 0.6);
  ctx.lineTo(fx - r * 0.25, fy + r * 0.3);
  ctx.lineTo(fx - r * 0.25, fy - r * 0.1);
  ctx.lineTo(fx - r * 0.75, fy - r * 0.1);
  ctx.closePath();
  ctx.fill();
}

function furnace(ctx, fx, fy, r, glow) {
  ctx.fillStyle = B();
  ctx.beginPath(); ctx.roundRect(fx - r, fy - r * 0.7, r * 2, r * 1.4, r * 0.25); ctx.fill();
  ctx.fillStyle = THEME.buildings.glow;
  ctx.globalAlpha *= glow;
  ctx.beginPath(); ctx.arc(fx, fy + r * 0.45, r * 0.55, Math.PI, 0); ctx.fill();
  ctx.globalAlpha /= glow;
}

function mould(ctx, fx, fy, r) {
  ctx.fillStyle = B();
  ctx.beginPath();
  ctx.moveTo(fx - r, fy - r * 0.6);
  ctx.lineTo(fx - r * 0.35, fy - r * 0.6);
  ctx.lineTo(fx - r * 0.35, fy);
  ctx.lineTo(fx + r * 0.35, fy);
  ctx.lineTo(fx + r * 0.35, fy - r * 0.6);
  ctx.lineTo(fx + r, fy - r * 0.6);
  ctx.lineTo(fx + r, fy + r * 0.6);
  ctx.lineTo(fx - r, fy + r * 0.6);
  ctx.closePath();
  ctx.fill();
}

function tank(ctx, fx, fy, r) {
  ctx.fillStyle = B();
  ctx.beginPath(); ctx.roundRect(fx - r * 0.85, fy - r * 0.55, r * 1.7, r * 1.15, r * 0.5); ctx.fill();
  ctx.fillStyle = H.body;
  ctx.fillRect(fx - r * 0.85, fy - r * 0.05, r * 1.7, r * 0.14);
}

function flask(ctx, fx, fy, r) {
  ctx.fillStyle = B();
  ctx.beginPath();
  ctx.moveTo(fx - r * 0.18, fy - r * 0.9);
  ctx.lineTo(fx + r * 0.18, fy - r * 0.9);
  ctx.lineTo(fx + r * 0.18, fy - r * 0.25);
  ctx.lineTo(fx + r * 0.8, fy + r * 0.7);
  ctx.lineTo(fx - r * 0.8, fy + r * 0.7);
  ctx.lineTo(fx - r * 0.18, fy - r * 0.25);
  ctx.closePath();
  ctx.fill();
}

/** Chain G powder mill: a powder keg with two hoops. */
function keg(ctx, fx, fy, r) {
  ctx.fillStyle = B();
  ctx.beginPath(); ctx.roundRect(fx - r * 0.6, fy - r * 0.8, r * 1.2, r * 1.6, r * 0.35); ctx.fill();
  ctx.fillStyle = THEME.shade;
  ctx.fillRect(fx - r * 0.6, fy - r * 0.4, r * 1.2, r * 0.16);
  ctx.fillRect(fx - r * 0.6, fy + r * 0.24, r * 1.2, r * 0.16);
}

function shellRing(ctx, fx, fy, r) {
  ctx.strokeStyle = B();
  ctx.lineWidth = r * 0.3;
  ctx.beginPath(); ctx.arc(fx, fy, r * 0.6, 0, TAU); ctx.stroke();
  ctx.fillStyle = B();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.fillRect(fx + Math.cos(a) * r * 0.85 - r * 0.12, fy + Math.sin(a) * r * 0.85 - r * 0.12, r * 0.24, r * 0.24);
  }
}

function spool(ctx, fx, fy, r) {
  ctx.strokeStyle = B();
  ctx.lineWidth = Math.max(1, r * 0.18);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(fx, fy - r * 0.45 + i * r * 0.42, r * 0.85, r * 0.26, 0, 0, TAU); ctx.stroke();
  }
}

/** The front symbol of a hall type; glow 0..1 = how bright the furnace mouth shines (smelter). */
export function hallFeature(type, glow = 0.5) {
  switch (type) {
    case 'boltshop': return anvil;
    case 'smelter': return (ctx, fx, fy, r) => furnace(ctx, fx, fy, r, glow);
    case 'foundry': return mould;
    case 'refinery': return tank;
    case 'acidworks': return flask;
    case 'flakworks': return shellRing;
    case 'powdermill': return keg;
    case 'winder': return spool;
    default: return () => {};
  }
}

/** ART I2: tower type of a chain letter. */
export const TOWER_OF_CHAIN = Object.fromEntries(Object.entries(CHAIN_OF_TOWER).map(([k, v]) => [v, k]));

/** Build bar (ART I2): the chain strip under an icon as CSS background – equal parts, var(--chain-a) … ('' = none). */
export function stripCss(letters) {
  if (!letters.length) return '';
  if (letters.length === 1) return `var(--chain-${letters[0].toLowerCase()})`;
  const w = 100 / letters.length;
  const parts = letters.map((l, i) => `var(--chain-${l.toLowerCase()}) ${(i * w).toFixed(1)}% ${((i + 1) * w).toFixed(1)}%`);
  return `linear-gradient(90deg, ${parts.join(', ')})`;
}

// ---------- I1 Rohstoff: flat plate with a chain band ----------
/** Raw-material sites drawn on a flat plate (ART I1 „offener Betrieb“). */
export const RAW_SITES = new Set(['sawmill', 'mine', 'colliery', 'pump', 'saline', 'gaswell', 'coppermine']);

export function rawKind(type) {
  return RAW_SITES.has(type);
}

/** Hex colour with its CIELAB lightness raised by dL (plate = biome ground + 8 L*). Returns '#rrggbb'. */
const lifted = new Map();
export function liftL(hex, dL) {
  const key = `${hex}|${dL}`;
  if (!lifted.has(key)) lifted.set(key, liftLab(hex, dL));
  return lifted.get(key);
}
function liftLab(hex, dL) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const gam = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fi = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
  const L = 116 * f(Y) - 16 + dL;
  const k = fi((L + 16) / 116) / Math.max(Y, 1e-6); // same chroma direction: scale linear RGB to the new luminance
  return '#' + [r, g, b].map((v) => gam(v * k).toString(16).padStart(2, '0')).join('');
}

/**
 * Draws the plate (fill = biome ground + lift) with the chain band at its lower edge (lit = the site works).
 * ART AD1: with `deck` (day biome) a dark plank deck instead – drop shadow, planks with joints, light edge top and left,
 * on snow a snow edge on top.
 */
export function drawRawPlate(ctx, x, y, s, fill, chains, lit, lip = false, deck = null) {
  const R = THEME.role.raw;
  const p = s * (deck ? deck.size : R.plate);
  const px = x + (s - p) / 2;
  const py = y + (s - p) / 2;
  if (deck) drawDeck(ctx, px, py, p, s, deck);
  else if (lip) { // ART X1: by day a lower lip under the plate – it lies flat, it does not stand
    const D = THEME.role.day;
    ctx.beginPath();
    ctx.roundRect(px, py + s * D.lip, p, p, s * R.radius);
    ctx.globalAlpha *= D.lipA; ctx.fillStyle = R.rim; ctx.fill(); ctx.globalAlpha /= D.lipA;
  }
  if (!deck) {
    ctx.beginPath();
    ctx.roundRect(px, py, p, p, s * R.radius);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = R.rim; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (!chains.length) return;
  const a0 = ctx.globalAlpha;
  const bh = s * R.band;
  const inset = s * R.radius * 0.5;
  const bw = (p - 2 * inset) / chains.length;
  ctx.globalAlpha = a0 * (lit ? R.bandA : THEME.role.hall.idleA);
  chains.forEach((l, i) => {
    ctx.fillStyle = THEME.chain[l];
    ctx.fillRect(px + inset + bw * i, py + p - bh - 1, bw, bh);
  });
  ctx.globalAlpha = a0;
}

/** ART AD1: plank deck p × p at px, py (s = tile size in px). */
function drawDeck(ctx, px, py, p, s, d) {
  const r = s * d.radius;
  ctx.beginPath();
  ctx.roundRect(px + s * d.shadow[0], py + s * d.shadow[1], p, p, r);
  ctx.fillStyle = d.shadowCol; ctx.fill();
  ctx.beginPath();
  ctx.roundRect(px, py, p, p, r);
  ctx.fillStyle = d.fill; ctx.fill();
  ctx.fillStyle = d.joint;
  for (let i = 1; i <= d.joints; i++) ctx.fillRect(px + r * 0.5, Math.round(py + s * d.gap * i), p - r, 1);
  ctx.fillStyle = d.light;
  ctx.fillRect(px + r, py, p - 2 * r, 1);
  ctx.fillRect(px, py + r, 1, p - 2 * r);
  ctx.strokeStyle = THEME.role.raw.rim; ctx.lineWidth = 1; ctx.stroke();
  if (d.snow) {
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * d.snow.a;
    ctx.beginPath();
    ctx.roundRect(px, py, p, s * d.snow.h, [r, r, 0, 0]);
    ctx.fillStyle = d.snow.color; ctx.fill();
    ctx.globalAlpha = a0;
  }
}

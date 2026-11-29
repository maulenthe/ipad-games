// Goods icons (FEEDBACK Info-Pass, Punkt 1): every good has its own small Canvas picture.
// Used on the map (carriers carry a token with the icon) and in the DOM panels (iconCanvas in ui.js).
// Draw only – no state. Colours come from THEME.goods / THEME.icons.
import { THEME } from './theme.js';

const TAU = Math.PI * 2;
const C = THEME.icons;

function line(ctx, w, color = THEME.outline) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function ingot(ctx, s, body, light) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.38, s * 0.2); ctx.lineTo(s * 0.38, s * 0.2);
  ctx.lineTo(s * 0.26, -s * 0.12); ctx.lineTo(-s * 0.26, -s * 0.12); ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); line(ctx, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, -s * 0.06); ctx.lineTo(s * 0.22, -s * 0.06); ctx.lineTo(s * 0.17, -s * 0.0); ctx.lineTo(-s * 0.17, 0); ctx.closePath();
  ctx.fillStyle = light; ctx.fill();
}

function lump(ctx, x, y, r, body, light) {
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.3);
  ctx.lineTo(x - r * 0.6, y - r * 0.7); ctx.lineTo(x + r * 0.3, y - r * 0.9);
  ctx.lineTo(x + r, y - r * 0.1); ctx.lineTo(x + r * 0.6, y + r * 0.8); ctx.lineTo(x - r * 0.5, y + r * 0.8);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); line(ctx, r * 0.18);
  ctx.beginPath(); ctx.moveTo(x - r * 0.45, y - r * 0.4); ctx.lineTo(x + r * 0.2, y - r * 0.6);
  ctx.strokeStyle = light; ctx.lineWidth = r * 0.22; ctx.stroke();
}

const DRAW = {
  wood(ctx, s) {
    // two logs, end grain to the front
    for (const [x, y] of [[-s * 0.1, s * 0.12], [s * 0.08, -s * 0.12]]) {
      ctx.beginPath(); ctx.roundRect(x - s * 0.3, y - s * 0.13, s * 0.56, s * 0.26, s * 0.13);
      ctx.fillStyle = THEME.goods.wood; ctx.fill(); line(ctx, s * 0.05);
      ctx.beginPath(); ctx.arc(x + s * 0.26, y, s * 0.12, 0, TAU);
      ctx.fillStyle = C.woodEnd; ctx.fill(); line(ctx, s * 0.04);
      ctx.beginPath(); ctx.arc(x + s * 0.26, y, s * 0.05, 0, TAU);
      ctx.strokeStyle = THEME.goods.wood; ctx.lineWidth = s * 0.025; ctx.stroke();
    }
  },
  bolts(ctx, s) {
    ctx.save(); ctx.rotate(-Math.PI / 4);
    ctx.beginPath(); ctx.rect(-s * 0.34, -s * 0.055, s * 0.56, s * 0.11);
    ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(s * 0.4, 0); ctx.lineTo(s * 0.2, -s * 0.12); ctx.lineTo(s * 0.2, s * 0.12); ctx.closePath();
    ctx.fillStyle = C.steel; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.lineTo(-s * 0.22, -s * 0.15); ctx.lineTo(-s * 0.18, 0); ctx.lineTo(-s * 0.22, s * 0.15); ctx.closePath();
    ctx.fillStyle = C.fletch; ctx.fill();
    ctx.restore();
  },
  ore(ctx, s) {
    lump(ctx, 0, s * 0.02, s * 0.36, THEME.goods.ore, C.stoneLight);
    for (const [x, y] of [[-s * 0.12, s * 0.06], [s * 0.12, -s * 0.06], [s * 0.04, s * 0.18]]) {
      ctx.beginPath(); ctx.arc(x, y, s * 0.05, 0, TAU); ctx.fillStyle = C.oreFleck; ctx.fill();
    }
  },
  coal(ctx, s) {
    lump(ctx, -s * 0.14, s * 0.12, s * 0.2, THEME.goods.coal, C.coalLight);
    lump(ctx, s * 0.16, s * 0.1, s * 0.18, THEME.goods.coal, C.coalLight);
    lump(ctx, 0, -s * 0.14, s * 0.2, THEME.goods.coal, C.coalLight);
  },
  iron(ctx, s) { ingot(ctx, s, THEME.goods.iron, C.ironLight); },
  copper(ctx, s) { ingot(ctx, s, THEME.goods.copper, C.copperLight); },
  grenades(ctx, s) {
    ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.27, 0, TAU);
    ctx.fillStyle = THEME.goods.grenades; ctx.fill(); line(ctx, s * 0.05);
    ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.03, s * 0.08, 0, TAU); ctx.fillStyle = C.ironLight; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.18); ctx.quadraticCurveTo(s * 0.22, -s * 0.34, s * 0.3, -s * 0.3);
    ctx.strokeStyle = C.fuse; ctx.lineWidth = s * 0.05; ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.31, -s * 0.31, s * 0.06, 0, TAU); ctx.fillStyle = C.spark; ctx.fill();
  },
  oil(ctx, s) {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.38);
    ctx.bezierCurveTo(s * 0.1, -s * 0.18, s * 0.28, -s * 0.02, s * 0.28, s * 0.14);
    ctx.arc(0, s * 0.14, s * 0.28, 0, Math.PI);
    ctx.bezierCurveTo(-s * 0.28, -s * 0.02, -s * 0.1, -s * 0.18, 0, -s * 0.38);
    ctx.fillStyle = THEME.goods.oil; ctx.fill(); line(ctx, s * 0.05, C.oilEdge);
    ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.14, s * 0.07, 0, TAU); ctx.fillStyle = C.oilSheen; ctx.fill();
  },
  fireoil(ctx, s) {
    // flask with burning oil
    ctx.beginPath(); ctx.rect(-s * 0.07, -s * 0.34, s * 0.14, s * 0.16);
    ctx.fillStyle = C.glass; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.27, 0, TAU);
    ctx.fillStyle = C.glass; ctx.fill(); line(ctx, s * 0.05);
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.22, -0.1 * Math.PI, 1.1 * Math.PI);
    ctx.closePath(); ctx.fillStyle = THEME.goods.fireoil; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.12, -s * 0.3, 0, -s * 0.22); ctx.quadraticCurveTo(-s * 0.12, -s * 0.3, 0, -s * 0.42);
    ctx.fillStyle = C.spark; ctx.fill();
  },
  coils(ctx, s) {
    ctx.beginPath(); ctx.roundRect(-s * 0.2, -s * 0.32, s * 0.4, s * 0.64, s * 0.06);
    ctx.fillStyle = C.core; ctx.fill(); line(ctx, s * 0.05);
    ctx.strokeStyle = THEME.goods.copper; ctx.lineWidth = s * 0.07;
    for (let i = 0; i < 5; i++) {
      const y = -s * 0.22 + i * s * 0.11;
      ctx.beginPath(); ctx.moveTo(-s * 0.26, y); ctx.lineTo(s * 0.26, y + s * 0.03); ctx.stroke();
    }
  },
};

// Effect icons for tower values (Info-Pass, Punkt 1): same size and style as the goods icons.
const FX = {
  damage(ctx, s) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? s * 0.16 : s * 0.38;
      const a = (i / 16) * TAU - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fillStyle = C.fxHot; ctx.fill(); line(ctx, s * 0.04);
  },
  rate(ctx, s) {
    ctx.beginPath();
    for (const x of [-s * 0.2, s * 0.08]) { ctx.moveTo(x, -s * 0.24); ctx.lineTo(x + s * 0.2, 0); ctx.lineTo(x, s * 0.24); }
    ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.12; ctx.stroke();
  },
  range(ctx, s) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, TAU); ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.07; ctx.stroke();
    ctx.setLineDash([s * 0.08, s * 0.08]);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, TAU); ctx.lineWidth = s * 0.05; ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.07, 0, TAU); ctx.fillStyle = C.fxCool; ctx.fill();
  },
  splash(ctx, s) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, TAU); ctx.fillStyle = C.fxHot; ctx.fill();
    ctx.strokeStyle = C.fxHot; ctx.lineWidth = s * 0.06;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.26, Math.sin(a) * s * 0.26); ctx.lineTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4); ctx.stroke();
    }
  },
  pierce(ctx, s) {
    ctx.beginPath(); ctx.rect(-s * 0.06, -s * 0.34, s * 0.12, s * 0.68); ctx.fillStyle = C.ironLight; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.lineTo(s * 0.28, 0);
    ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.08; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.22, -s * 0.13); ctx.lineTo(s * 0.22, s * 0.13); ctx.closePath(); ctx.fillStyle = C.fxCool; ctx.fill();
  },
  burn(ctx, s) {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.32, -s * 0.1, s * 0.3, s * 0.36, 0, s * 0.36);
    ctx.bezierCurveTo(-s * 0.3, s * 0.36, -s * 0.32, -s * 0.02, -s * 0.08, -s * 0.18);
    ctx.quadraticCurveTo(-s * 0.04, -s * 0.02, 0, -s * 0.4);
    ctx.fillStyle = THEME.goods.fireoil; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.arc(0, s * 0.16, s * 0.1, 0, TAU); ctx.fillStyle = C.spark; ctx.fill();
  },
  chain(ctx, s) {
    ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.4); ctx.lineTo(-s * 0.16, s * 0.04); ctx.lineTo(s * 0.06, s * 0.04); ctx.lineTo(-s * 0.1, s * 0.4);
    ctx.lineTo(s * 0.22, -s * 0.06); ctx.lineTo(0, -s * 0.06); ctx.lineTo(s * 0.18, -s * 0.4); ctx.closePath();
    ctx.fillStyle = C.spark; ctx.fill(); line(ctx, s * 0.04);
  },
};

/** True when a good or an effect has its own icon (test: every good in CONFIG.goods has one). */
export function hasIcon(key) {
  return !!(DRAW[key] ?? FX[key]);
}

/** Draws the icon of a good or an effect (FX keys), centred at (x, y), fitting a box of size s. Unknown keys: a plain dot. */
export function drawGoodIcon(ctx, good, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const f = DRAW[good] ?? FX[good];
  if (f) f(ctx, s);
  else { ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, TAU); ctx.fillStyle = THEME.goods[good] ?? THEME.muted; ctx.fill(); }
  ctx.restore();
}

// Carrier tokens: one pre-drawn sprite per good (a round chip with the icon), drawn with drawImage on the map.
const SPRITE = 48; // px – drawn once, then scaled
const sprites = new Map();

/** Sprite canvas of a carrier token for a good (created on first use). */
export function goodToken(good) {
  let c = sprites.get(good);
  if (!c) {
    c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(SPRITE, SPRITE) : document.createElement('canvas');
    c.width = SPRITE; c.height = SPRITE;
    const ctx = c.getContext('2d');
    const r = SPRITE / 2;
    ctx.beginPath(); ctx.arc(r, r, r - 2, 0, TAU);
    ctx.fillStyle = C.token; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = THEME.goods[good] ?? THEME.muted; ctx.stroke();
    drawGoodIcon(ctx, good, r, r, SPRITE * 0.86);
    sprites.set(good, c);
  }
  return c;
}

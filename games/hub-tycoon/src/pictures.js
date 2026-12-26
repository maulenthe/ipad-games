// Small pictures for cards and lists, drawn with the same code as the map: what the manual shows is what the game shows.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { TEXT, profit } from './texts.js';
import { paint, whenPainted } from './painting.js';
import { drawAirport, drawTooMany } from './airport.js';
import { drawPlane } from './planes.js';
import { shapePath } from './shapes.js';
import { bandRadius } from './view.js';

const C = THEME.color;
const INK = THEME.routesOnPaper;
const TAU = Math.PI * 2;
const HALL = CONFIG.airport.hall;
const UP = -Math.PI / 2;

/** A canvas of width × height CSS pixels. `view` ({ k, ox, oy }) shows a piece of the painting below; without it the ground stays clear. */
export function picture(cls, width, height, view, draw) {
  const cv = document.createElement('canvas');
  cv.className = cls; cv.setAttribute('aria-hidden', 'true');
  cv.width = width * 2; cv.height = height * 2;
  cv.style.aspectRatio = `${width} / ${height}`;
  const ctx = cv.getContext('2d');
  const all = () => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.textBaseline = 'middle';
    if (view) paint(ctx, { w: width, h: height, ...view });
    draw(ctx, width, height);
  };
  all();
  if (view) whenPainted(all);
  return cv;
}

const crowd = (list) => ({ n: list.length, sign: (i) => list[i][0], color: (i) => list[i][1] });
function airport(ctx, x, y, shape, list = [], o = {}) {
  drawAirport(ctx, { x, y, shape, hall: HALL, start: UP, ring: 0, grow: 1, terminal: 0, runway: 0, ...crowd(list), ...o });
}
function route(ctx, a, b, color, bend = 0.22, dashed = false) {
  const cx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend; const cy = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend;
  for (const [width, paint_, dx, dy, dash] of [[13, C.shadow, 2, 4], [9.5, C.paper, 0, 0], [5.5, color, 0, 0, dashed]]) {
    ctx.lineWidth = width; ctx.strokeStyle = paint_; ctx.setLineDash(dash ? [2, 13] : []);
    ctx.beginPath(); ctx.moveTo(a[0] + dx, a[1] + dy); ctx.quadraticCurveTo(cx + dx, cy + dy, b[0] + dx, b[1] + dy); ctx.stroke();
  }
  ctx.setLineDash([]);
  return (t) => ({ x: (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * cx + t * t * b[0], y: (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * cy + t * t * b[1],
    angle: Math.atan2((1 - t) * (cy - a[1]) + t * (b[1] - cy), (1 - t) * (cx - a[0]) + t * (b[0] - cx)) });
}
function chip(ctx, x, y, value) {
  const text = profit(value);
  ctx.font = `700 15px ${THEME.font}`;
  const width = ctx.measureText(text).width + 22;
  for (const [color, dy] of [[C.shadow, 3], [C.paper, 0]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - width / 2, y - 14 + dy, width, 28, 9); ctx.fill(); }
  ctx.fillStyle = value < 0 ? C.alarmInk : C.good; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 1);
}
function flag(ctx, x, y, text) {
  ctx.font = `700 19px ${THEME.font}`;
  const width = ctx.measureText(text).width + 30;
  for (const [color, dy] of [[C.shadow, 4], [C.sun, 0]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x - width / 2, y - 14 + dy); ctx.lineTo(x + width / 2, y - 14 + dy); ctx.lineTo(x + width / 2 - 8, y + dy);
    ctx.lineTo(x + width / 2, y + 14 + dy); ctx.lineTo(x - width / 2, y + 14 + dy); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText(text, x - 3, y + 1);
}
function finger(ctx, x, y) {
  ctx.fillStyle = C.ink; ctx.strokeStyle = C.paper; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.fill(); ctx.stroke();
}
function dotted(ctx, a, b) {
  ctx.lineWidth = 5; ctx.strokeStyle = C.paper; ctx.setLineDash([1, 13]);
  ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]);
}
function star(ctx, x, y, r, on = true) {
  shapePath(ctx, 'star', x, y, r);
  ctx.fillStyle = on ? C.sun : C.line; ctx.fill();
}

const LAND = { k: 1.5, ox: -1090, oy: -520 }; // southern Germany: calm green
const W = 340; const Hh = 212;

/** One picture per card of "So spielst du", by card id. */
const CARD = {
  goal(ctx) {
    const at = route(ctx, [92, 128], [262, 86], THEME.routes[0]);
    airport(ctx, 92, 128, 'triangle', [['square', INK[0]], ['square', INK[0]], ['square', INK[0]], ['circle', INK[2]], ['square', INK[0]], ['circle', INK[2]], ['star', null]]);
    airport(ctx, 262, 86, 'square', [['triangle', INK[0]], ['triangle', INK[0]]]);
    const p = at(0.55); drawPlane(ctx, 'prop', p.x, p.y, p.angle, 20, THEME.routes[0], 0.7, 1);
  },
  move(ctx) {
    const at = route(ctx, [70, 150], [176, 62], THEME.routes[2]);
    airport(ctx, 70, 150, 'circle', [['diamond', INK[2]]]);
    airport(ctx, 176, 62, 'diamond');
    airport(ctx, 280, 142, 'star');
    const p = at(0.5); drawPlane(ctx, 'jet', p.x, p.y, p.angle, 22, THEME.routes[2], 0.4, 1);
    dotted(ctx, [176, 62], [262, 128]);
    finger(ctx, 250, 119);
  },
  money(ctx) {
    const at = route(ctx, [64, 70], [206, 150], THEME.routes[3], -0.2);
    airport(ctx, 64, 70, 'cross', [['pentagon', INK[3]], ['pentagon', INK[3]]]);
    airport(ctx, 268, 96, 'pentagon', [], { terminal: 1, runway: 1, hall: HALL + CONFIG.build.terminal.hall });
    const p = at(0.45); drawPlane(ctx, 'jet', p.x, p.y, p.angle, 22, THEME.routes[3], 1, 1);
    chip(ctx, 110, 150, 12);
  },
  danger(ctx) {
    const list = Array.from({ length: HALL }, (_, i) => [i % 3 ? 'square' : 'circle', INK[i % 3 ? 1 : 5]]);
    route(ctx, [120, 128], [330, 60], THEME.routes[1]);
    airport(ctx, 120, 128, 'star', list, { n: HALL + 3, ring: 0.62 });
    drawTooMany(ctx, 120, 128, HALL, HALL + 3);
    flag(ctx, 120, 44, TEXT.rush.network);
  },
  tips(ctx) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = C.shadow; ctx.beginPath(); ctx.arc(72 + i * 100, 112, 41, 0, TAU); ctx.fill();
      ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(70 + i * 100, 106, 40, 0, TAU); ctx.fill();
      star(ctx, 70 + i * 100, 107, 22);
    }
  },
};
export const cardPicture = (id) => picture('pic', W, Hh, LAND, CARD[id]);

const mini = (draw) => picture('ico-pic', 56, 56, null, (ctx) => { ctx.translate(28, 28); draw(ctx); });
const small = (ctx, k, f) => { ctx.save(); ctx.scale(k, k); f(); ctx.restore(); };

/** A sign of the game, by its id in TEXT.signs. */
const SIGN = {
  traveller: (ctx) => { [['square', INK[0], -15, 6], ['circle', INK[2], 2, -8], ['triangle', INK[1], 16, 8]].forEach(([s, c, x, y]) => { shapePath(ctx, s, x, y, 8); ctx.fillStyle = c; ctx.fill(); }); },
  noWay: (ctx) => { shapePath(ctx, 'star', 0, 0, 12); ctx.fillStyle = C.paper; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = C.ink; ctx.stroke(); },
  hall: (ctx) => small(ctx, 0.5, () => airport(ctx, 0, 0, 'circle', Array.from({ length: HALL }, () => ['square', INK[2]]))),
  ring: (ctx) => small(ctx, 0.5, () => airport(ctx, 0, 0, 'circle', Array.from({ length: HALL }, () => ['square', INK[2]]), { n: HALL + 2, ring: 0.6 })),
  tooMany: (ctx) => small(ctx, 1.5, () => drawTooMany(ctx, -(bandRadius(HALL) + 15) * 0.86, -(bandRadius(HALL) + 15) * 0.86, HALL, HALL + 3)),
  flag: (ctx) => small(ctx, 0.8, () => flag(ctx, 3, 0, '   ')),
  dashed: (ctx) => { for (const [w, c, d] of [[9.5, C.paperDeep, []], [5.5, THEME.routes[2], [2, 13]]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.setLineDash(d); ctx.beginPath(); ctx.moveTo(-24, 10); ctx.quadraticCurveTo(0, -18, 24, 6); ctx.stroke(); } ctx.setLineDash([]); },
  stripe: (ctx) => drawPlane(ctx, 'jet', 0, 0, -0.5, 24, THEME.routes[0], 0.9, 0),
  profit: (ctx) => small(ctx, 0.62, () => chip(ctx, 0, 0, 7)),
  week: (ctx) => { for (let i = 0; i < 7; i++) { ctx.fillStyle = i < 3 ? C.ink : i === 3 ? C.sun : C.line; ctx.beginPath(); ctx.arc(-21 + i * 7, 0, 2.8, 0, TAU); ctx.fill(); } },
  stars: (ctx) => { star(ctx, -16, 2, 8); star(ctx, 0, 2, 8); star(ctx, 16, 2, 8, false); },
};
export const signPicture = (id) => mini(SIGN[id]);

export const cityPicture = (shape) => mini((ctx) => {
  ctx.fillStyle = C.paperDeep; ctx.beginPath(); ctx.arc(0, 0, 23, 0, TAU); ctx.fill();
  ctx.fillStyle = C.ink; shapePath(ctx, shape, 0, 0, 11.5); ctx.fill();
});
export const planePicture = (type, size = 56) => picture('ico-pic', size, size, null, (ctx) => drawPlane(ctx, type, size / 2, size / 2, -Math.PI / 4, size * (type === 'jumbo' ? 0.45 : 0.41), C.sun, 0, 0));
export const buildPicture = (what) => mini((ctx) => small(ctx, 0.44, () => airport(ctx, 0, 0, 'circle', [], what === 'terminal' ? { terminal: 1, hall: HALL + CONFIG.build.terminal.hall, n: 0 } : { runway: 1 })));

function coin(ctx, x, y, r) {
  ctx.fillStyle = C.paperDeep; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = C.sun; ctx.lineWidth = r * 0.11; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, TAU); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.font = `700 ${r * 0.8}px ${THEME.font}`; ctx.textAlign = 'center'; ctx.fillText('€', x, y + r * 0.06);
}
function clock(ctx, x, y, r) {
  ctx.fillStyle = C.paperDeep; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = C.sun; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.8, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = r * 0.09; ctx.beginPath(); ctx.moveTo(x, y - r * 0.72); ctx.lineTo(x, y + r * 0.48); ctx.stroke();
}
/** What a reward gives, small (list) or large (weekend card, on the painting). */
export function perkPicture(id, large = false, place = 0) {
  const perk = CONFIG.perks[id];
  const [w, h] = large ? [288, 176] : [56, 56];
  const view = large ? [{ k: 1.5, ox: -760, oy: -560 }, { k: 1.5, ox: -1240, oy: -700 }][place % 2] : null;
  return picture(large ? 'art' : 'ico-pic', w, h, view, (ctx) => {
    const k = large ? 1 : 0.31;
    ctx.translate(w / 2, h / 2); ctx.scale(k, k);
    if (perk.planes) {
      const two = perk.planes.length > 1;
      perk.planes.forEach((type, i) => drawPlane(ctx, type, two ? -52 + i * 104 : 0, two ? 12 - i * 24 : -4, -0.5, two ? 44 : 62, C.sun, 0, large ? 1 : 0, C.ink));
    } else if (perk.hall) {
      const more = HALL + perk.hall;
      small(ctx, 1.25, () => drawAirport(ctx, { x: 0, y: 0, shape: 'star', hall: more, n: more, start: UP, ring: 0, grow: 1, sign: () => 'circle', color: (i) => (i < HALL ? C.ink : C.sun) }));
    } else if (perk.ground) {
      if (large) { ctx.fillStyle = C.shadow; ctx.beginPath(); ctx.arc(4, 8, 62, 0, TAU); ctx.fill(); ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(0, 0, 64, 0, TAU); ctx.fill(); }
      clock(ctx, 0, 0, 58);
    } else {
      for (const [x, y] of [[-40, 18], [40, 14], [0, -14]]) {
        if (large) { ctx.fillStyle = C.shadow; ctx.beginPath(); ctx.arc(x + 4, y + 7, 40, 0, TAU); ctx.fill(); ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(x, y, 41, 0, TAU); ctx.fill(); }
        coin(ctx, x, y, 37);
      }
    }
  });
}

/** The app icon: the aircraft of the title pulls its route over the painting. Everything stays clear of the rounded corners. */
export function drawAppIcon(cv) {
  const s = cv.width; const ctx = cv.getContext('2d');
  const k = s / 440;
  paint(ctx, { w: s, h: s, k, ox: -600 * k, oy: -330 * k });
  ctx.lineCap = ctx.lineJoin = 'round';
  const x = s * 0.56; const y = s * 0.46; const r = s * 0.27;
  for (const [width, color, d] of [[r * 0.27, C.shadow, r * 0.09], [r * 0.23, C.paper, 0], [r * 0.13, THEME.routes[0], 0]]) {
    ctx.lineWidth = width; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(-s * 0.05 + d, s * 1.02 + d); ctx.quadraticCurveTo(s * 0.2 + d, s * 0.72 + d, x - r * 0.6 + d, y + r * 0.42 + d); ctx.stroke();
  }
  drawPlane(ctx, 'jet', x, y, -0.62, r, THEME.routes[0], 0, 1, C.ink);
}

// The career as one picture: your home airport, seen from above at a slant, on the painted land (ART.md).
// It begins as a grass strip with a shed and grows with every level won: hall, tower, second runway, terminal, pier, lights.
// Stars decorate it: two stars raise a flag at the part of that level, three plant trees beside it.
// Drawn in code with the same paper, ink and aircraft as the map. No words in here.
import { THEME } from './theme.js';
import { paint } from './painting.js';
import { drawPlane } from './planes.js';

const C = THEME.color;
const TAU = Math.PI * 2;
const W = 1180; const H = 660; // the picture is composed for this size; larger screens show more land around it
const U = 11; const OX = 628; const OY = 322; // one ground unit in pixels, and where the middle of the first runway lies
const AX = U * 0.87; const AY = U * 0.42; const AZ = U * 0.86;
/** Ground (gx to the lower right, gy to the lower left, z up) -> picture. */
const P = (gx, gy, z = 0) => [OX + (gx - gy) * AX, OY + (gx + gy) * AY - z * AZ];
const PAINT = THEME.airfield;

/** Where the tag of a level stands (ground and height), in level order. The seventh spot does not exist: the grass strip is the start. */
const TAGS = [[-19, -11, 12], [12.5, -25.5, 18.4], [24.5, 13, 2], [2, -21, 8.4], [-2.4, -5.4, 0], [31, 0, 2]];
/** Flag (two stars) and trees (three stars) of each level. */
const FLAGS = [[-24.6, -7.4, 5], [11.3, -24.3, 13.1], [28.5, 20, 0], [9.6, -18.4, 3.4], [0.9, -8.6, 2.2], [-33, -4.5, 0]];
const TREES = [[[-36, -13], [-38.2, -10], [-35, -16.5]], [[16.5, -27.5], [18.6, -25.6]], [[31, 14], [32.5, 17.5], [30.5, 20.5]], [[-10.6, -22], [-12.6, -19.6], [-9, -24.6]], [[13.4, -4.8], [14.8, -12.6]], [[-38, 7], [-35, 9], [-31.5, 10.5]]];

const ease = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;

function poly(ctx, pts, fill, line = C.ink, width = 2.2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = width; ctx.stroke(); }
}
/** Draw in ground units: (gx, gy) are x and y of the canvas until restore(). */
function onGround(ctx) { ctx.save(); ctx.transform(AX, AY, -AX, AY, OX, OY); }
/** Draw on the wall that faces the viewer's left (gy fixed): x runs along the wall, y up. */
function onLeftWall(ctx, gx, gy) { const [x, y] = P(gx, gy); ctx.save(); ctx.transform(AX, AY, 0, -AZ, x, y); }
/** Draw on the wall that faces the viewer's right (gx fixed): x runs along the wall towards the back, y up. */
function onRightWall(ctx, gx, gy) { const [x, y] = P(gx, gy); ctx.save(); ctx.transform(AX, -AY, 0, -AZ, x, y); }

function shadow(ctx, x0, y0, x1, y1, h) {
  onGround(ctx);
  ctx.fillStyle = PAINT.shade;
  ctx.beginPath(); ctx.roundRect(x0 + 0.3, y0 + 0.3, x1 - x0 + h * 0.75, y1 - y0 + h * 0.12, 0.5); ctx.fill();
  ctx.restore();
}

/** A house: lit wall to the left, shaded wall to the right, roof on top. */
function box(ctx, x0, y0, x1, y1, h, top = C.paper, left = C.paper, right = C.paperDeep) {
  shadow(ctx, x0, y0, x1, y1, h);
  poly(ctx, [P(x1, y1), P(x1, y0), P(x1, y0, h), P(x1, y1, h)], right);
  poly(ctx, [P(x0, y1), P(x1, y1), P(x1, y1, h), P(x0, y1, h)], left);
  poly(ctx, [P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)], top);
}

function tree(ctx, gx, gy, r = 1) {
  const [x, y] = P(gx, gy);
  ctx.fillStyle = PAINT.shade;
  ctx.beginPath(); ctx.ellipse(x + 7 * r, y + 3 * r, 11 * r, 5 * r, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = PAINT.tree; ctx.beginPath(); ctx.arc(x, y - 9 * r, 10.5 * r, 0, TAU); ctx.fill();
  ctx.fillStyle = PAINT.leaf; ctx.beginPath(); ctx.arc(x - 3 * r, y - 12 * r, 5.5 * r, 0, TAU); ctx.fill();
}

function flag(ctx, gx, gy, z) {
  const [x, y] = P(gx, gy, z);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 30); ctx.stroke();
  poly(ctx, [[x, y - 30], [x + 20, y - 25], [x, y - 19]], C.sun, C.ink, 1.6);
}

/** An aircraft standing on the ground, drawn like those on the map and laid flat. */
function parked(ctx, type, gx, gy, angle, r) {
  const [x, y] = P(gx, gy);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.64);
  drawPlane(ctx, type, 0, 0, angle, r, C.sun, 0, 0.35, C.ink);
  ctx.restore();
}

function runway(ctx, x0, y0, x1, y1, share, grass) {
  onGround(ctx);
  const along = x1 - x0 > y1 - y0;
  const X1 = along ? x0 + (x1 - x0) * share : x1; const Y1 = along ? y1 : y0 + (y1 - y0) * share;
  if (grass) {
    ctx.fillStyle = PAINT.rim; ctx.beginPath(); ctx.roundRect(x0 - 0.4, y0 - 0.4, X1 - x0 + 0.8, Y1 - y0 + 0.8, 1.4); ctx.fill();
    ctx.fillStyle = PAINT.grass; ctx.beginPath(); ctx.roundRect(x0, y0, X1 - x0, Y1 - y0, 1.2); ctx.fill();
    ctx.fillStyle = PAINT.mown;
    for (let x = x0 + 2; x < X1 - 3; x += 6) ctx.fillRect(x, y0 + 0.5, 3, Y1 - y0 - 1);
    ctx.fillStyle = C.paper;
    for (const [x, y] of [[x0 + 0.6, y0 + 0.4], [x0 + 0.6, Y1 - 1.2], [X1 - 2.2, y0 + 0.4], [X1 - 2.2, Y1 - 1.2]]) ctx.fillRect(x, y, 1.6, 0.8);
  } else {
    ctx.fillStyle = PAINT.shade; ctx.beginPath(); ctx.roundRect(x0 + 0.3, y0 + 0.5, X1 - x0, Y1 - y0, 0.8); ctx.fill();
    ctx.fillStyle = C.paper; ctx.beginPath(); ctx.roundRect(x0 - 0.35, y0 - 0.35, X1 - x0 + 0.7, Y1 - y0 + 0.7, 1); ctx.fill();
    ctx.fillStyle = PAINT.asphalt; ctx.beginPath(); ctx.roundRect(x0, y0, X1 - x0, Y1 - y0, 0.7); ctx.fill();
    ctx.strokeStyle = C.paper; ctx.lineWidth = 0.34; ctx.lineCap = 'butt'; ctx.setLineDash([2.2, 1.8]);
    ctx.beginPath();
    if (along) { ctx.moveTo(x0 + 3.5, (y0 + y1) / 2); ctx.lineTo(X1 - 3.5, (y0 + y1) / 2); } else { ctx.moveTo((x0 + x1) / 2, y0 + 3.5); ctx.lineTo((x0 + x1) / 2, Y1 - 3.5); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.paper;
    for (let i = 0; i < 4; i++) {
      const o = 0.75 + i * 0.95;
      if (along) { ctx.fillRect(x0 + 0.9, y0 + o, 1.7, 0.5); if (share === 1) ctx.fillRect(X1 - 2.6, y0 + o, 1.7, 0.5); } else { ctx.fillRect(x0 + o, y0 + 0.9, 0.5, 1.7); if (share === 1) ctx.fillRect(x0 + o, Y1 - 2.6, 0.5, 1.7); }
    }
  }
  ctx.restore();
}

/** A staked plot: here the next part will stand. */
function plot(ctx, x0, y0, x1, y1) {
  onGround(ctx);
  ctx.strokeStyle = C.paper; ctx.lineWidth = 0.3; ctx.setLineDash([0.9, 0.8]); ctx.lineCap = 'butt';
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.restore();
  for (const [gx, gy] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
    const [x, y] = P(gx, gy);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 9); ctx.stroke();
    ctx.fillStyle = C.sun; ctx.fillRect(x, y - 10, 6, 4);
  }
}

// --- The parts, in the order they are built. g: 0–1 while a part rises. ---------------------------------------------
const PARTS = [
  { // 0 grass strip, shed, windsock, the first aircraft
    plot: null,
    ground(ctx, g, has) { if (!has[1]) runway(ctx, -34, -2.6, 34, 2.6, 1, true); },
    draw(ctx) {
      box(ctx, -31, -10.5, -27, -7.5, 2.6, PAINT.tile, PAINT.wood, PAINT.woodShade);
      onLeftWall(ctx, -31, -7.5); ctx.fillStyle = PAINT.door; ctx.fillRect(1.3, 0, 1.4, 1.9); ctx.restore();
      const [x, y] = P(-12, 8);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.stroke();
      poly(ctx, [[x, y - 35], [x + 24, y - 30], [x + 23, y - 24], [x, y - 25]], C.sun, C.ink, 1.6);
      ctx.strokeStyle = C.paper; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 9, y - 32.6); ctx.lineTo(x + 9, y - 25.4); ctx.moveTo(x + 17, y - 31); ctx.lineTo(x + 17, y - 24.8); ctx.stroke();
    },
    planes(ctx, g, has) { if (!has[4]) parked(ctx, 'prop', -8, -5.6, 0.45, 23); },
  },
  { // 1 a paved runway and the hall
    plot: [-24, -15, -14, -7],
    ground(ctx, g) { runway(ctx, -34, -2.6, 34, 2.6, 1, true); runway(ctx, -34, -2.6, 34, 2.6, g, false); },
    draw(ctx, g) {
      const h = 5 * g; const top = 5 * g + 3.6 * g;
      shadow(ctx, -24, -15, -14, -7, h + 2);
      poly(ctx, [P(-14, -7), P(-14, -15), P(-14, -15, h), P(-14, -7, h)], C.paperDeep);
      // The arched roof: from the front arch back to the rear one.
      ctx.beginPath();
      ctx.moveTo(...P(-24, -7, h)); ctx.quadraticCurveTo(...P(-19, -7, top + 3.2 * g), ...P(-14, -7, h));
      ctx.lineTo(...P(-14, -15, h)); ctx.quadraticCurveTo(...P(-19, -15, top + 3.2 * g), ...P(-24, -15, h));
      ctx.closePath(); ctx.fillStyle = PAINT.roof; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(...P(-24, -7)); ctx.lineTo(...P(-14, -7)); ctx.lineTo(...P(-14, -7, h)); ctx.quadraticCurveTo(...P(-19, -7, top + 3.2 * g), ...P(-24, -7, h));
      ctx.closePath(); ctx.fillStyle = C.paper; ctx.fill(); ctx.stroke();
      onLeftWall(ctx, -24, -7); ctx.fillStyle = PAINT.door; ctx.beginPath(); ctx.roundRect(1.6, 0, 6.8, 4.4 * g, [0.8, 0.8, 0, 0]); ctx.fill(); ctx.restore();
    },
  },
  { // 2 the tower
    plot: [11, -27, 14, -24],
    draw(ctx, g) {
      box(ctx, 11, -27, 14, -24, 10.5 * g);
      if (g < 0.7) return;
      const k = ease((g - 0.7) / 0.3); const z = 10.5 * g;
      poly(ctx, [P(14.9, -23.1, z), P(14.9, -27.9, z), P(14.9, -27.9, z + 2.6 * k), P(14.9, -23.1, z + 2.6 * k)], PAINT.glass);
      poly(ctx, [P(10.1, -23.1, z), P(14.9, -23.1, z), P(14.9, -23.1, z + 2.6 * k), P(10.1, -23.1, z + 2.6 * k)], PAINT.glassLit);
      poly(ctx, [P(9.7, -28.3, z + 2.6 * k), P(15.3, -28.3, z + 2.6 * k), P(15.3, -22.7, z + 2.6 * k), P(9.7, -22.7, z + 2.6 * k)], C.paper);
      const [x, y] = P(12.5, -25.5, z + 2.6 * k);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 15 * k); ctx.stroke();
      ctx.fillStyle = C.alarm; ctx.beginPath(); ctx.arc(x, y - 15 * k, 2.6, 0, TAU); ctx.fill();
    },
  },
  { // 3 the second runway
    plot: [22, -30, 27, 24],
    ground(ctx, g) { runway(ctx, 22, -30, 27, 24, g, false); },
    draw() {},
  },
  { // 4 the terminal with its apron
    plot: [-6, -24, 10, -18],
    ground(ctx, g) {
      onGround(ctx);
      ctx.globalAlpha = g; ctx.fillStyle = PAINT.apron; ctx.beginPath(); ctx.roundRect(-7.5, -18, 19, 12.4, 1); ctx.fill();
      ctx.fillStyle = PAINT.asphalt; ctx.fillRect(-5.4, -5.6, 2.4, 3); ctx.fillRect(7.6, -5.6, 2.4, 3); // taxiways to the runway
      ctx.fillRect(10, -22.6, 30, 1.6); // the road to town
      ctx.restore();
    },
    draw(ctx, g) {
      const h = 3.4 * g;
      box(ctx, -6, -24, 10, -18, h);
      onLeftWall(ctx, -6, -18);
      ctx.fillStyle = PAINT.glass; ctx.fillRect(0.7, 0.5 * g, 14.6, 1.9 * g);
      ctx.fillStyle = C.paper; for (let x = 2.5; x < 15; x += 1.83) ctx.fillRect(x, 0.5 * g, 0.22, 1.9 * g);
      ctx.restore();
      if (g === 1) box(ctx, -0.5, -23, 4.5, -19, h + 1.1, C.paperDeep);
    },
    planes(ctx, g, has) { if (g === 1 && !has[5]) parked(ctx, 'prop', -3.5, -11.6, -2.1, 21); },
  },
  { // 5 the pier with its jets
    plot: [0.5, -18, 3.5, -8.2],
    draw(ctx, g) {
      box(ctx, 0.5, -18, 3.5, -18 + 9.8 * g, 2.2, PAINT.roof);
      if (g < 1) return;
      for (const y of [-15.6, -11.4]) { box(ctx, 3.5, y, 5.4, y + 0.9, 1.5, C.paperDeep); box(ctx, -1.4, y, 0.5, y + 0.9, 1.5, C.paperDeep); }
    },
    planes(ctx, g) {
      if (g < 1) return;
      parked(ctx, 'jet', 7.9, -14.9, 2.62, 24); parked(ctx, 'jumbo', -5.6, -12.4, 0.52, 31); parked(ctx, 'prop', 7.7, -9.6, 2.62, 19);
    },
  },
  { // 6 lights: evening over the airport
    plot: null,
    draw() {},
  },
];

function lamp(ctx, gx, gy, z = 0, r = 2) {
  const [x, y] = P(gx, gy, z);
  ctx.globalAlpha = 0.28; ctx.fillStyle = PAINT.lamp; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

/** Evening: the land dims, the lamps come on one after the other. `all` is the whole screen in the units of the picture. */
function lights(ctx, all, g, has) {
  ctx.fillStyle = PAINT.dusk; ctx.globalAlpha = Math.min(1, g * 1.6); ctx.fillRect(...all); ctx.globalAlpha = 1;
  const spots = [];
  for (let x = -33; x <= 33; x += 3) spots.push([x, -3.2], [x, 3.2]);
  if (has[3]) for (let y = -29; y <= 23; y += 3) if (Math.abs(y) > 4) spots.push([21.4, y], [27.6, y]);
  for (let i = 1; i <= 5; i++) spots.push([-34 - i * 2.4, 0]);
  const n = Math.round(spots.length * g);
  for (let i = 0; i < n; i++) lamp(ctx, spots[i][0], spots[i][1], 0, 1.8);
  if (g < 1) return;
  // Windows: the houses are awake.
  onLeftWall(ctx, -6, -18); ctx.fillStyle = PAINT.lamp; ctx.fillRect(0.7, 0.5, 14.6, 1.9); ctx.fillStyle = C.ink; for (let x = 2.5; x < 15; x += 1.83) ctx.fillRect(x, 0.5, 0.22, 1.9); ctx.restore();
  onLeftWall(ctx, -24, -7); ctx.fillStyle = PAINT.lamp; ctx.beginPath(); ctx.roundRect(1.6, 0, 6.8, 4.4, [0.8, 0.8, 0, 0]); ctx.fill(); ctx.restore();
  poly(ctx, [P(10.1, -23.1, 10.5), P(14.9, -23.1, 10.5), P(14.9, -23.1, 13.1), P(10.1, -23.1, 13.1)], PAINT.lamp);
  poly(ctx, [P(14.9, -23.1, 10.5), P(14.9, -27.9, 10.5), P(14.9, -27.9, 13.1), P(14.9, -23.1, 13.1)], PAINT.lampShade);
  lamp(ctx, 12.5, -25.5, 14.6, 3.2);
  lamp(ctx, -29, -7.5, 1.4, 1.6);
}

/**
 * Paint the airport. done: one flag per level (won or not), in career order. stars: stars per level.
 * grow: { part, g } while a new part rises. Returns nothing; tagSpots() tells where the tags stand.
 */
export function drawHomeAirport(ctx, w, h, done, stars, grow = null) {
  const s = Math.min(w / W, h / H);
  const has = [true, ...done]; // part 0 always stands
  const g = (i) => (grow && grow.part === i ? ease(grow.g) : 1);
  // The land: a calm piece of the atlas, far inland.
  paint(ctx, { w, h, k: Math.max(w / 330, h / 190), ox: w / 2 - 1118 * Math.max(w / 330, h / 190), oy: h / 2 - 404 * Math.max(w / 330, h / 190) });
  ctx.save();
  ctx.translate((w - W * s) / 2, (h - H * s) / 2); ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  onGround(ctx); ctx.fillStyle = PAINT.field; ctx.beginPath(); ctx.roundRect(-40, -27, 82, 36, 6); ctx.fill(); ctx.restore();
  for (const [x, y, r] of [[-41, -22, 1.1], [-38, -25.5, 0.9], [36, -27, 1], [39.5, -24, 1.2], [14, 13, 1.1], [17.5, 14.5, 0.9], [-12, 15, 1], [-44, -6, 1], [40, 9, 0.9]]) tree(ctx, x, y, r);
  for (let i = 0; i < PARTS.length; i++) if (has[i]) PARTS[i].ground?.(ctx, g(i), has);
  const next = has.indexOf(false);
  if (next > 0 && PARTS[next].plot && !grow) plot(ctx, ...PARTS[next].plot);
  // Houses from the back to the front.
  for (const i of [2, 4, 1, 0, 5]) if (has[i]) PARTS[i].draw(ctx, g(i), has);
  for (const i of [0, 4, 5]) if (has[i]) PARTS[i].planes?.(ctx, g(i), has);
  for (let i = 0; i < done.length; i++) {
    if (!done[i] || (grow && grow.part === i + 1 && grow.g < 1)) continue;
    if (stars[i] >= 3) for (const [x, y] of TREES[i]) tree(ctx, x, y);
    if (stars[i] >= 2) flag(ctx, ...FLAGS[i]);
  }
  if (has[6]) lights(ctx, [-(w - W * s) / 2 / s, -(h - H * s) / 2 / s, w / s, h / s], g(6), has);
  ctx.restore();
}

/** Where the note "after level n: …" of a part that is not built yet stands: at the front corner of its staked plot (the lights: beside the runway). */
export function plotSpot(part, w, h) {
  const s = Math.min(w / W, h / H);
  const plot = PARTS[part].plot;
  const [x, y] = plot ? P(plot[2], plot[3]) : P(-14, 9);
  return { x: (w - W * s) / 2 + x * s, y: (h - H * s) / 2 + y * s + 22 };
}

/** Where the tag of level i (0-based) stands on a screen of w × h. */
export function tagSpot(i, w, h) {
  const s = Math.min(w / W, h / H);
  const [x, y] = P(...TAGS[i]);
  return { x: (w - W * s) / 2 + x * s, y: (h - H * s) / 2 + y * s };
}

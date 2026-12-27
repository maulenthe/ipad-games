// One airport: a bright disc with the sign of the city. Waiting travellers stand on paper around it;
// the paper closes to a full circle when the hall is full. Then the disc turns red and the ring runs.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { shapePath } from './shapes.js';
import { bandRadius, seatAngle, seatStep } from './view.js';

const C = THEME.color;
const S = THEME.size;
const TAU = Math.PI * 2;

/** Two parallel runways reach out from under the airport: one above the other, never crossed (a cross would read as "closed"). */
function drawRunways(ctx, x, y, outer) {
  const half = outer + 19;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.3);
  for (const dy of [-13, 13]) {
    ctx.fillStyle = C.shadow; ctx.beginPath(); ctx.roundRect(-half + 1, dy - 5, half * 2, 17, 4); ctx.fill();
    ctx.fillStyle = C.paper; ctx.beginPath(); ctx.roundRect(-half - 2, dy - 10, half * 2 + 4, 20, 5); ctx.fill();
    ctx.fillStyle = C.inkSoft; ctx.beginPath(); ctx.roundRect(-half, dy - 8, half * 2, 16, 3); ctx.fill();
    ctx.strokeStyle = C.paper; ctx.lineWidth = 2; ctx.lineCap = 'butt';
    ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(-half + 4, dy); ctx.lineTo(half - 4, dy); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

/**
 * o: { x, y, shape, hall, start, gap (opening of the circle, radians), n, sign(i), color(i) (null: no way, drawn hollow), shown (eased n), terminal 0–2, runway 0–1, ring 0–1, grow (scale of the disc) }
 */
export function drawAirport(ctx, o) {
  const { x, y, hall, gap = 0 } = o;
  const R = bandRadius(hall);
  const outer = R + S.bandWidth / 2;
  const hot = o.n > hall || o.ring > 0.004;
  const step = seatStep(hall, gap);
  const size = (S.city + 7 * (o.terminal ?? 0)) * (o.grow ?? 1);
  if (o.runway) drawRunways(ctx, x, y, outer);
  if (hot) {
    // With an opening the disc is a cake without one slice: the short route stays in view.
    const edge = o.start - (Math.min(CONFIG.airport.group, hall) / 2) * step;
    ctx.fillStyle = C.shadow;
    ctx.beginPath(); if (gap) ctx.moveTo(x + 2, y + 5); ctx.arc(x + 2, y + 5, outer + 3, edge, edge + TAU - gap); ctx.fill();
    ctx.fillStyle = C.alarmPale;
    ctx.beginPath(); if (gap) ctx.moveTo(x, y); ctx.arc(x, y, outer, edge, edge + TAU - gap); ctx.fill();
    if (gap) { ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill(); }
    ctx.lineCap = 'butt'; ctx.lineWidth = S.ringWidth;
    ctx.globalAlpha = 0.28; ctx.strokeStyle = C.alarm;
    ctx.beginPath(); ctx.arc(x, y, outer, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, outer, -TAU / 4, -TAU / 4 + TAU * Math.max(0.01, o.ring)); ctx.stroke();
    // Two marks on the ring, each with a star: a ring that runs over one costs that star (CONFIG.stars).
    for (const share of [CONFIG.stars.three, CONFIG.stars.two]) {
      const a = -TAU / 4 + TAU * share; const cos = Math.cos(a); const sin = Math.sin(a);
      ctx.lineWidth = 3; ctx.strokeStyle = C.ink;
      ctx.beginPath(); ctx.moveTo(x + cos * (outer - 6), y + sin * (outer - 6)); ctx.lineTo(x + cos * (outer + 6), y + sin * (outer + 6)); ctx.stroke();
      const sx = x + cos * (outer + 16); const sy = y + sin * (outer + 16);
      // Grey like the star in the head: lost for the level once any ring ran over this mark (o.stars: stars left, from the highest ring).
      const lost = o.stars === undefined ? o.ring >= share : o.stars < (share === CONFIG.stars.three ? 3 : 2);
      ctx.fillStyle = lost ? C.inkSoft : C.sun; ctx.strokeStyle = C.paper; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.6 : 8; const t = -TAU / 4 + (i * TAU) / 10; ctx[i ? 'lineTo' : 'moveTo'](sx + Math.cos(t) * r, sy + Math.sin(t) * r); }
      ctx.closePath(); ctx.stroke(); ctx.fill();
    }
  } else {
    // The paper grows with the crowd, seat by seat, and closes to a circle when the hall is full.
    const seats = Math.min(hall, o.shown ?? o.n);
    const last = Math.max(0, seats - 1); const whole = Math.floor(last);
    const from = seatAngle(o.start, 0, hall, gap);
    const to = seats >= hall && !gap ? from + TAU
      : seatAngle(o.start, whole, hall, gap) + (seatAngle(o.start, Math.min(hall - 1, whole + 1), hall, gap) - seatAngle(o.start, whole, hall, gap)) * (last - whole);
    for (const [color, dx, dy, wide] of [[C.shadow, 2, 5, 4], [C.shadow, 1, 3, 1], [C.paper, 0, 0, 0]]) {
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.beginPath(); ctx.arc(x + dx, y + dy, size + wide, 0, TAU); ctx.fill();
      if (seats <= 0.05) continue;
      ctx.lineCap = 'round'; ctx.lineWidth = Math.min(1, seats) * (outer - size + 2 + wide);
      ctx.beginPath(); ctx.arc(x + dx, y + dy, (outer + size - 2) / 2, from, to + 0.001); ctx.stroke();
    }
  }
  // A built terminal is a wider house with an ink wall.
  if (o.terminal) {
    ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, size - 4, 0, TAU); ctx.fill(); ctx.stroke();
    if (o.terminal > 1) { ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, size - 9, 0, TAU); ctx.stroke(); }
  }
  ctx.fillStyle = C.ink;
  shapePath(ctx, o.shape, x, y, (S.city + 2 * (o.terminal ?? 0)) * (o.grow ?? 1) * 0.53);
  ctx.fill();
  const r = Math.min(S.symbol, R * step * 0.42);
  for (let i = 0; i < o.n && i < hall; i++) {
    const a = seatAngle(o.start, i, hall, gap);
    const color = o.color(i);
    // A traveller without a way is hollow: the form says it, not only the colour.
    shapePath(ctx, o.sign(i), x + Math.cos(a) * R, y + Math.sin(a) * R, color ? r : r - 1.2);
    if (color) { ctx.fillStyle = color; ctx.fill(); } else { ctx.fillStyle = C.paper; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = C.ink; ctx.stroke(); }
  }
}

/** More than the hall holds: the number says how many must leave. Drawn above the aircraft. */
export function drawTooMany(ctx, x, y, hall, n) {
  if (n <= hall) return;
  const outer = bandRadius(hall) + S.bandWidth / 2;
  const bx = x + outer * 0.86; const by = y + outer * 0.86;
  ctx.fillStyle = C.alarmInk;
  ctx.beginPath(); ctx.arc(bx, by, 15, 0, TAU); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = C.paper; ctx.stroke();
  ctx.fillStyle = C.paper;
  ctx.font = `700 15px ${THEME.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`+${n - hall}`, bx - 1, by + 1);
}

/** Only the running red ring, once more: above aircraft that stand at the airport. */
export function drawRing(ctx, x, y, hall, ring) {
  ctx.lineCap = 'round'; ctx.lineWidth = S.ringWidth; ctx.strokeStyle = C.alarm;
  ctx.beginPath(); ctx.arc(x, y, bandRadius(hall) + S.bandWidth / 2, -TAU / 4, -TAU / 4 + TAU * Math.max(0.01, ring)); ctx.stroke();
}

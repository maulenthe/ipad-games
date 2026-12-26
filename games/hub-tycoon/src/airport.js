// One airport: a bright disc with the sign of the city. Waiting travellers stand on paper around it;
// the paper closes to a full circle when the hall is full. Then the disc turns red and the ring runs.
import { THEME } from './theme.js';
import { shapePath } from './shapes.js';
import { bandRadius, seatAngle } from './view.js';

const C = THEME.color;
const S = THEME.size;
const TAU = Math.PI * 2;

/** Two crossing runways reach out from under the airport. */
function drawRunways(ctx, x, y, outer) {
  const half = outer + 17;
  for (const angle of [-0.42, 0.42]) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = C.shadow; ctx.beginPath(); ctx.roundRect(-half + 1, -5, half * 2, 17, 4); ctx.fill();
    ctx.fillStyle = C.paper; ctx.beginPath(); ctx.roundRect(-half - 2, -10, half * 2 + 4, 20, 5); ctx.fill();
    ctx.fillStyle = C.inkSoft; ctx.beginPath(); ctx.roundRect(-half, -8, half * 2, 16, 3); ctx.fill();
    ctx.strokeStyle = C.paper; ctx.lineWidth = 2; ctx.lineCap = 'butt';
    ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(-half + 4, 0); ctx.lineTo(half - 4, 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
}

/**
 * o: { x, y, shape, hall, start, n, sign(i), color(i), shown (eased n), terminal 0–2, runway 0–1, ring 0–1, grow (scale of the disc) }
 */
export function drawAirport(ctx, o) {
  const { x, y, hall } = o;
  const R = bandRadius(hall);
  const outer = R + S.bandWidth / 2;
  const hot = o.n > hall || o.ring > 0.004;
  const step = TAU / hall;
  const size = (S.city + 7 * (o.terminal ?? 0)) * (o.grow ?? 1);
  if (o.runway) drawRunways(ctx, x, y, outer);
  if (hot) {
    ctx.fillStyle = C.shadow;
    ctx.beginPath(); ctx.arc(x + 2, y + 5, outer + 3, 0, TAU); ctx.fill();
    ctx.fillStyle = C.alarmPale;
    ctx.beginPath(); ctx.arc(x, y, outer, 0, TAU); ctx.fill();
    ctx.lineCap = 'butt'; ctx.lineWidth = S.ringWidth;
    ctx.globalAlpha = 0.28; ctx.strokeStyle = C.alarm;
    ctx.beginPath(); ctx.arc(x, y, outer, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, outer, -TAU / 4, -TAU / 4 + TAU * Math.max(0.01, o.ring)); ctx.stroke();
  } else {
    // The paper grows from both ends with the crowd.
    const seats = Math.min(hall, o.shown ?? o.n);
    const whole = Math.floor(seats); const part = seats - whole;
    const from = o.start - step * (Math.floor(Math.max(0, whole - 1) / 2) + (whole && whole % 2 === 0 ? part : 0));
    const to = o.start + step * (Math.floor(whole / 2) + (whole % 2 ? part : 0));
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
  const r = Math.min(S.symbol, R * step * 0.41);
  for (let i = 0; i < o.n && i < hall; i++) {
    const a = seatAngle(o.start, i, hall);
    ctx.fillStyle = o.color(i);
    shapePath(ctx, o.sign(i), x + Math.cos(a) * R, y + Math.sin(a) * R, r);
    ctx.fill();
  }
}

/** More than the hall holds: the number says how many must leave. Drawn above the aircraft. */
export function drawTooMany(ctx, x, y, hall, n) {
  if (n <= hall) return;
  const outer = bandRadius(hall) + S.bandWidth / 2;
  const bx = x + outer * 0.86; const by = y + outer * 0.86;
  ctx.fillStyle = C.alarm;
  ctx.beginPath(); ctx.arc(bx, by, 15, 0, TAU); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = C.paper; ctx.stroke();
  ctx.fillStyle = C.paper;
  ctx.font = `700 15px ${THEME.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`+${n - hall}`, bx - 1, by + 1);
}

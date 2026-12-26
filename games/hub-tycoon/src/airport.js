// One airport: a bright disc with the sign of the city. Waiting travellers stand on paper around it;
// the paper closes to a full circle when the hall is full. Then the disc turns red and the ring runs.
import { THEME } from './theme.js';
import { shapePath } from './shapes.js';
import { bandRadius, seatAngle } from './view.js';

const C = THEME.color;
const S = THEME.size;
const TAU = Math.PI * 2;

/**
 * o: { x, y, shape, hall, start, n, sign(i), color(i), shown (eased n), ring 0–1, grow (scale of the disc) }
 */
export function drawAirport(ctx, o) {
  const { x, y, hall } = o;
  const R = bandRadius(hall);
  const outer = R + S.bandWidth / 2;
  const hot = o.n > hall || o.ring > 0.004;
  const step = TAU / hall;
  const size = S.city * (o.grow ?? 1);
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
      ctx.lineCap = 'round'; ctx.lineWidth = Math.min(1, seats) * (S.bandWidth + wide);
      ctx.beginPath(); ctx.arc(x + dx, y + dy, R, from, to + 0.001); ctx.stroke();
    }
  }
  ctx.fillStyle = C.ink;
  shapePath(ctx, o.shape, x, y, size * 0.53);
  ctx.fill();
  const r = Math.min(S.symbol, R * step * 0.36);
  for (let i = 0; i < o.n && i < hall; i++) {
    const a = seatAngle(o.start, i, hall);
    ctx.fillStyle = o.color(i);
    shapePath(ctx, o.sign(i), x + Math.cos(a) * R, y + Math.sin(a) * R, r);
    ctx.fill();
  }
  // More than the hall holds: the number says how many must leave.
  if (o.n > hall) {
    const bx = x + outer * 0.86; const by = y + outer * 0.86;
    ctx.fillStyle = C.alarm;
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, TAU); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = C.paper; ctx.stroke();
    ctx.fillStyle = C.paper;
    ctx.font = `700 15px ${THEME.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`+${o.n - hall}`, bx - 1, by + 1);
  }
}

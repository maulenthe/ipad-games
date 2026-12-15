// NK-176 (3.0 point 3/6): a bowman stands on every archer tower. By day he looks out over the land, at night he turns to the
// enemy the tower can reach and draws his bow as the tower reloads, so a working tower reads at a glance. Render-only.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { col } from './landscape.js';
import { buildingDef } from './sim/rules.js';

const C = THEME.towerCrew;

/** Where the bowman stands on this picture, as parts of the picture size from its centre; null = no bowman. */
export function crewSpot(name) {
  return C.spots[name] ?? null;
}

/** The bowman's pose on tower slot `s`: { face: ±1, draw: 0..1 (bow pulled), aim: true when he has a target }. */
export function bowmanPose(state, s, now, out = { face: 1, draw: 0, aim: false }) {
  const b = s.building;
  const def = buildingDef(b.type, b.level, b.path);
  let best = null; let bestD = (def.range ?? 0) ** 2;
  if (state.phase === 'night') {
    for (const e of state.enemies) {
      const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2;
      if (d <= bestD) { bestD = d; best = e; }
    }
  }
  out.aim = !!best;
  if (best) {
    out.face = best.x < s.x ? -1 : 1;
    // cd runs from the interval down to 0; the bow is pulled while it runs, loose right after the shot.
    const left = Math.max(0, b.cd ?? 0) / (def.interval || 1);
    out.draw = left > C.loose ? 0 : 1 - left / C.loose;
  } else {
    // By day he turns now and then to look over the other side.
    out.face = Math.sin(now * C.lookSpeed + s.id * 2.3) < 0 ? -1 : 1;
    out.draw = 0;
  }
  return out;
}

/** Head, shoulders and bow above the parapet at (x, y) (the parapet's top edge), in the tower's own transform. */
export function drawBowman(ctx, x, y, pose, t) {
  const f = pose.face;
  ctx.save(); ctx.translate(x, y); ctx.scale(C.scale, C.scale);
  oval(ctx, 0, -2.5, 3.2, 3.4, col('guard', t)); // shoulders
  oval(ctx, 0, -7.4, 2.2, 2.2, col('skin', t));
  oval(ctx, -f * 0.4, -8.4, 2.6, 1.9, col('hood', t)); // hood
  // The bow on the facing side: a curve, the string pulled back by `draw`.
  const bx = f * 4; const by = -5;
  const pull = pose.draw * C.pull;
  ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(bx - f, by - 5); ctx.quadraticCurveTo(bx + f * 2.2, by, bx - f, by + 5); ctx.stroke();
  ctx.strokeStyle = col('stakeLight', t); ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(bx - f, by - 5); ctx.lineTo(bx - f - f * pull, by); ctx.lineTo(bx - f, by + 5); ctx.stroke();
  if (pose.aim && pose.draw > 0.15) {
    ctx.strokeStyle = col('helm', t); ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(bx - f - f * pull, by); ctx.lineTo(bx + f * 3.5, by); ctx.stroke();
  }
  ctx.restore();
}

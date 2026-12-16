// NK-177 (3.0 point 3/6): barracks, market and guild with life. A sentry paces at the barracks door and holds a torch at night;
// a market has a stall, crates and buyers (one more per level); a guild hangs out its sign and a craftsman works at the bench.
// Render-only: the spots come from the prop layout in village-props.js, poses are pure functions of time.
import { THEME, mix } from './theme.js';
import { oval, drawPool } from './drawing.js';
import { col } from './landscape.js';

const TR = THEME.village.trades;
const TUNIC = ['villager', 'villagerAlt', 'villagerMoss'];

/** Props for one barracks, market or guild at (sx, sy): the first free spot of each kind. Spots are [dx, dy] world px in front of
 *  the building (larger y), so the picture does not hide them; `fits(x, y, r)` = the spot is free. Buyers stand in front of the
 *  stall; no stall, no buyers. */
export function tradeProps(b, sx, sy, fits) {
  const out = [];
  const first = (spots, r) => spots.map(([dx, dy]) => [sx + dx, sy + dy]).find(([x, y]) => fits(x, y, r));
  if (b.type === 'barracks') {
    const p = first(TR.sentry, 5);
    if (p) out.push({ kind: 'sentry', x: p[0], y: p[1], arm: b.path === 'knights' ? 'shield' : 'spear' });
  } else if (b.type === 'house' && b.path === 'market') {
    const p = first(TR.stall, 16);
    if (p) {
      out.push({ kind: 'stall', x: p[0], y: p[1] });
      for (let i = 0; i < b.level; i++) {
        out.push({ kind: 'buyer', x: p[0] + (i - (b.level - 1) / 2) * TR.buyerGap, y: p[1] + TR.buyerFront, look: i % TUNIC.length });
      }
    }
    const c = first(TR.crates, 8);
    if (c) out.push({ kind: 'crates', x: c[0], y: c[1], level: b.level });
  } else if (b.type === 'house' && b.path === 'guild') {
    const sign = first(TR.sign, 5);
    if (sign) out.push({ kind: 'sign', x: sign[0], y: sign[1], level: b.level });
    const bench = first(TR.bench, 9);
    if (bench) out.push({ kind: 'bench', x: bench[0], y: bench[1], level: b.level });
  } else if (TR.tools[b.type]) {
    // Woodcutter, stonemason and mine: a worker at his piece in front of the building (log, stone block, ore rock).
    const w = first(TR.bench, 9);
    if (w) out.push({ kind: 'work', x: w[0], y: w[1], tool: TR.tools[b.type], level: b.level });
  }
  return out;
}

/** Where a pacing figure is: stands, walks `span` px across, stands, walks back. { dx, face, walking }. */
export function pacePose(seed, now, period, span, out = { dx: 0, face: 1, walking: false }) {
  const k = ((now / period + seed * 0.37) % 1 + 1) % 1;
  const W = TR.walkShare;
  const half = (1 - 2 * W) / 2;
  if (k < half) { out.dx = -span / 2; out.face = 1; out.walking = false; }
  else if (k < half + W) { out.dx = -span / 2 + span * (k - half) / W; out.face = 1; out.walking = true; }
  else if (k < 2 * half + W) { out.dx = span / 2; out.face = -1; out.walking = false; }
  else { out.dx = span / 2 - span * (k - 2 * half - W) / W; out.face = -1; out.walking = true; }
  return out;
}

/** The pose of a trade figure at `now`, or null when he is not out (buyers and craftsmen go home at night).
 *  The sentry paces by day and stands still at the door at night. */
export function tradePose(p, seed, now, night, out = { dx: 0, face: 1, walking: false, swing: 0 }) {
  out.swing = 0;
  if (p.kind === 'sentry') {
    if (night) { out.dx = 0; out.face = seed % 2 ? 1 : -1; out.walking = false; return out; }
    return pacePose(seed, now, TR.sentryPeriod, TR.sentrySpan, out);
  }
  if (night) return null;
  if (p.kind === 'buyer') return pacePose(seed, now, TR.buyerPeriod, TR.buyerSpan, out);
  if (p.kind === 'bench' || p.kind === 'work') {
    out.dx = TR.smith[0]; out.face = -1; out.walking = false;
    out.swing = 0.5 + 0.5 * Math.sin(now * (TR.swingSpeed[p.tool] ?? TR.hammerSpeed) + seed); // 1 = tool raised, 0 = struck
    return out;
  }
  return null;
}

/** A small person at (x, y): shadow, legs, tunic, head, cap. Returns the y of the body for what he holds. */
function person(ctx, x, y, face, tunic, t, step, stoop = 0) {
  const by = y - 2 - Math.abs(step) * 0.6;
  oval(ctx, x + 1.5, y + 3.2, 3.8, 1.6, col('hillShade', t, 0.4));
  oval(ctx, x - 1.2 + step * 1.2, y + 1.4, 1, 1.7, col('hood', t));
  oval(ctx, x + 1.2 - step * 1.2, y + 1.4, 1, 1.7, col('hood', t));
  oval(ctx, x, by, 2.8, 3.8, col(tunic, t));
  oval(ctx, x + face * stoop, by - 5.2 + stoop, 2.1, 2.1, col('skin', t));
  return by;
}

const pose = { dx: 0, face: 1, walking: false, swing: 0 };

/** A market stall with a striped awning and a few baskets of goods (the village green's market and a market's own stall). */
export function drawStall(ctx, x, y, t, shade = col('hillShade', t, 0.42)) {
  const V = THEME.village;
  oval(ctx, x + 2, y + 6, 18, 5, shade);
  ctx.fillStyle = col('trunk', t);
  ctx.fillRect(x - 15, y - 14, 2, 18); ctx.fillRect(x + 13, y - 14, 2, 18);
  ctx.fillStyle = col('stake', t); ctx.fillRect(x - 15, y - 2, 30, 6);
  ctx.fillStyle = col('stakeLight', t); ctx.fillRect(x - 15, y - 2, 30, 1.6);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? mix(V.awning[0], V.awning[1], t) : col('snow', t);
    ctx.fillRect(x - 17 + i * 34 / 6, y - 20, 34 / 6 + 0.3, 8);
  }
  oval(ctx, x - 7, y - 3, 3.5, 2.2, col('field', t));
  oval(ctx, x, y - 3, 3.5, 2.2, col('blossom', t));
  oval(ctx, x + 7, y - 3, 3.5, 2.2, col('leaf', t));
}

/** Draws one trade prop (kinds: sentry, stall, buyer, crates, sign, bench, work); returns false for other kinds. */
export function drawTrade(ctx, p, now, t, gust, seed, fade) {
  const { x, y } = p;
  const night = t > 0.5;
  switch (p.kind) {
    case 'stall':
      drawStall(ctx, x, y, t);
      return true;
    case 'sentry': {
      const q = tradePose(p, seed, now, night, pose);
      const step = q.walking ? Math.sin(now * THEME.life.step + seed) : 0;
      ctx.save(); ctx.translate(x + q.dx, y); ctx.scale(THEME.life.folkScale, THEME.life.folkScale);
      const by = person(ctx, 0, 0, q.face, 'guard', t, step);
      oval(ctx, -q.face * 0.4, by - 6.4, 2.4, 1.5, col('helm', t)); // helmet
      // Spear upright in the front hand; a knight carries a round shield on his arm instead.
      ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(q.face * 3, by + 4); ctx.lineTo(q.face * 3, by - 11); ctx.stroke();
      ctx.fillStyle = col('helm', t);
      ctx.beginPath(); ctx.moveTo(q.face * 3, by - 14); ctx.lineTo(q.face * 3 - 1, by - 11); ctx.lineTo(q.face * 3 + 1, by - 11); ctx.closePath(); ctx.fill();
      if (p.arm === 'shield') { oval(ctx, -q.face * 2.6, by, 2.2, 3, mix(THEME.village.awning[0], THEME.village.awning[1], t)); oval(ctx, -q.face * 2.6, by, 0.8, 0.9, col('helm', t)); }
      if (night) {
        // A torch in the other hand; warm light on the door.
        const f = 0.85 + 0.15 * Math.sin(now * 11 + seed);
        drawPool(ctx, -q.face * 3, by, TR.torchGlow, TR.torchGlow * 0.6, 0.85 * f * t);
        oval(ctx, -q.face * 3, by - 4.5, 1.4 * f, 2.2 * f, THEME.village.flameOuter);
        oval(ctx, -q.face * 3, by - 4, 0.7, 1.2 * f, THEME.village.flameInner);
      }
      ctx.restore();
      return true;
    }
    case 'buyer': {
      const q = tradePose(p, seed + p.look * TR.buyerOffset, now, night, pose); // buyers at one stall keep their own pace
      if (!q || fade <= 0) return true;
      const step = q.walking ? Math.sin(now * THEME.life.step + seed + p.look) : 0;
      ctx.globalAlpha = fade;
      ctx.save(); ctx.translate(x + q.dx, y); ctx.scale(THEME.life.folkScale, THEME.life.folkScale);
      // Standing, he leans to the goods; walking, he carries his basket.
      const by = person(ctx, 0, 0, q.face, TUNIC[p.look], t, step, q.walking ? 0 : 0.8);
      oval(ctx, -q.face * 3, by + 0.5, 2.2, 1.8, col('stake', t));
      ctx.restore();
      ctx.globalAlpha = 1;
      return true;
    }
    case 'crates': {
      // Wooden crates with lids, sacks beside them; more goods each level.
      const shade = col('hillShade', t, 0.42);
      oval(ctx, x + 3, y + 3, 13, 3.5, shade);
      const crate = (cx, cy, s) => {
        ctx.fillStyle = col('stake', t); ctx.fillRect(cx - s, cy - s * 1.6, s * 2, s * 1.6);
        ctx.fillStyle = col('stakeLight', t); ctx.fillRect(cx - s, cy - s * 1.6, s * 2, s * 0.4);
        ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(cx - s, cy - s * 1.6); ctx.lineTo(cx + s, cy); ctx.stroke();
      };
      crate(x - 5, y + 1, 4.5);
      crate(x + 4, y + 1, 4);
      if (p.level >= 3) crate(x - 1, y - 6, 3.6);
      oval(ctx, x + 11, y - 1, 3, 3.6, col('field', t));
      oval(ctx, x + 11, y - 4, 1.6, 0.8, col('trunk', t));
      if (p.level >= 3) oval(ctx, x - 12, y - 1, 2.8, 3.4, col('dirtLight', t));
      return true;
    }
    case 'sign': {
      // A post with an arm; the board swings in the wind and shows the guild's crossed hammers.
      ctx.save(); ctx.translate(x, y); ctx.scale(TR.signScale, TR.signScale);
      oval(ctx, 2, 1.5, 4, 1.4, col('hillShade', t, 0.42));
      ctx.fillStyle = col('trunk', t);
      ctx.fillRect(-1, -22, 2, 23); ctx.fillRect(-1, -22, 11, 1.8);
      const a = TR.signSwing * (gust / THEME.village.wind.bend) * Math.sin(now * 2.1 + seed);
      ctx.translate(7, -20); ctx.rotate(a);
      ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-3, 3); ctx.moveTo(3, 0); ctx.lineTo(3, 3); ctx.stroke();
      const w = p.level >= 3 ? 6 : 5;
      if (p.level >= 3) { ctx.fillStyle = mix(TR.gild[0], TR.gild[1], t); ctx.fillRect(-w - 0.8, 2.2, 2 * w + 1.6, 9.6); }
      ctx.fillStyle = col('stakeLight', t); ctx.fillRect(-w, 3, 2 * w, 8);
      ctx.strokeStyle = mix(TR.gild[0], TR.gild[1], t); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-3, 9.5); ctx.lineTo(3, 4.5); ctx.moveTo(3, 9.5); ctx.lineTo(-3, 4.5); ctx.stroke();
      ctx.restore();
      return true;
    }
    case 'bench': {
      // A work bench with a plank on it; by day a craftsman hammers at it, chips fly on the stroke.
      oval(ctx, x + 2, y + 2, 10, 2.6, col('hillShade', t, 0.42));
      ctx.fillStyle = col('trunk', t); ctx.fillRect(x - 7, y - 5, 1.6, 6); ctx.fillRect(x + 5.4, y - 5, 1.6, 6);
      ctx.fillStyle = col('stake', t); ctx.fillRect(x - 8, y - 7, 16, 2.6);
      ctx.fillStyle = col('stakeLight', t); ctx.fillRect(x - 5, y - 8.4, 9, 1.4);
      if (p.level >= 3) { ctx.fillStyle = col('rock', t); ctx.fillRect(x - 13, y - 4, 4, 4); ctx.fillStyle = col('rockLight', t); ctx.fillRect(x - 13, y - 4, 4, 1.2); }
      swinger(ctx, p, x, y, seed, now, t, night, fade, 'hammer', 'villagerMoss');
      return true;
    }
    case 'work':
      drawPiece(ctx, p, x, y, t);
      swinger(ctx, p, x, y, seed, now, t, night, fade, p.tool, TR.tunic[p.tool]);
      return true;
  }
  return false;
}

/** The piece a worker strikes, left of him: a log on a chopping block, a stone block, a rock with ore (one more on level 3). */
function drawPiece(ctx, p, x, y, t) {
  oval(ctx, x + 2, y + 2, 10, 2.6, col('hillShade', t, 0.42));
  const two = p.level >= 3;
  if (p.tool === 'axe') {
    ctx.fillStyle = col('trunk', t); ctx.fillRect(x - 6, y - 5, 9, 6);
    oval(ctx, x - 1.5, y - 5, 4.5, 1.8, col('stakeLight', t));
    oval(ctx, x - 1.5, y - 5, 2, 0.8, col('stake', t)); // year rings
    if (two) { ctx.fillStyle = col('stake', t); ctx.fillRect(x - 14, y - 2, 7, 3); oval(ctx, x - 14, y - 0.5, 1.4, 1.5, col('stakeLight', t)); }
  } else if (p.tool === 'chisel') {
    ctx.fillStyle = col('rock', t); ctx.fillRect(x - 7, y - 7, 10, 8);
    ctx.fillStyle = col('rockLight', t); ctx.fillRect(x - 7, y - 7, 10, 2);
    if (two) { ctx.fillStyle = col('rock', t); ctx.fillRect(x - 15, y - 3, 6, 4); ctx.fillStyle = col('rockLight', t); ctx.fillRect(x - 15, y - 3, 6, 1.2); }
  } else {
    oval(ctx, x - 2, y - 3, 6, 4.5, col('rock', t));
    oval(ctx, x - 3, y - 5, 3, 1.8, col('rockLight', t));
    ctx.fillStyle = THEME.village.oreGlint;
    ctx.fillRect(x - 4, y - 3, 1.4, 1.4); ctx.fillRect(x, y - 1.5, 1.2, 1.2);
    if (two) { oval(ctx, x - 12, y - 1, 3.2, 2.6, col('rock', t)); ctx.fillRect(x - 12.5, y - 1.5, 1.2, 1.2); }
  }
}

/** A worker who swings his tool at the piece in front of him (by day; he goes home at dusk). On the stroke chips fly. */
function swinger(ctx, p, x, y, seed, now, t, night, fade, tool, tunic) {
  const q = tradePose(p, seed, now, night, pose);
  if (!q || fade <= 0) return;
  ctx.globalAlpha = fade;
  ctx.save(); ctx.translate(x + q.dx, y); ctx.scale(THEME.life.folkScale, THEME.life.folkScale);
  const stoop = (1 - q.swing) * 1.2;
  const by = person(ctx, 0, 0, q.face, tunic, t, 0, stoop);
  oval(ctx, q.face * stoop - q.face * 0.4, by - 6.2 + stoop, 2.3, 1.4, col('hood', t));
  const ang = q.face * (-0.6 + (1 - q.swing) * 2.4);
  const hx = q.face * 2.2; const hy = by - 1;
  const len = tool === 'hammer' ? 5.5 : 7;
  const tx = hx + Math.sin(ang) * len; const ty = hy - Math.cos(ang) * len;
  ctx.strokeStyle = col('trunk', t); ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
  // The head across the handle: a mallet, an axe blade to one side, a pick pointed to both.
  const ca = Math.cos(ang); const sa = Math.sin(ang);
  const [back, front, width] = TR.heads[tool];
  ctx.strokeStyle = col('rock', t); ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(tx - ca * back, ty - sa * back); ctx.lineTo(tx + ca * front, ty + sa * front); ctx.stroke();
  if (q.swing < 0.15) {
    const chip = tool === 'pick' ? THEME.village.oreGlint : col(tool === 'chisel' ? 'rockLight' : 'stakeLight', t, 0.85);
    oval(ctx, tx + q.face * 1.5, ty + 1, 1.6, 1, chip);
    oval(ctx, tx + q.face * 3, ty - 1.5, 1, 0.7, chip);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

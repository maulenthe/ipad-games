// NK-176 (3.0 point 3/6): a bowman stands on every archer tower. By day he looks out over the land, at night he turns to the
// enemy the tower can reach and draws his bow as the tower reloads, so a working tower reads at a glance. Render-only.
import { THEME } from './theme.js';
import { oval } from './drawing.js';
import { col } from './landscape.js';
import { buildingDef } from './sim/rules.js';
import { buildingSpriteName } from './sprites.js';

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

/** Head, shoulders and bow above the parapet at (x, y) (the parapet's top edge), in the tower's own transform.
 * `path` shows what the tower became: 'longbow' = a bow as tall as the man, 'ballista' = a great crossbow on the parapet that he loads. */
export function drawBowman(ctx, x, y, pose, t, path = null) {
  const f = pose.face;
  ctx.save(); ctx.translate(x, y); ctx.scale(C.scale, C.scale);
  if (path === 'ballista') {
    // The man stands behind his machine: stock, the two arms of the bow, the string, the bolt.
    oval(ctx, -f * 3.4, -3, 3, 3.2, col('guard', t));
    oval(ctx, -f * 3.4, -7.6, 2.1, 2.1, col('skin', t));
    oval(ctx, -f * 3.8, -8.5, 2.5, 1.8, col('hood', t));
    const pull = pose.draw * C.pull * 1.4;
    ctx.lineCap = 'round';
    for (const [w, c] of [[3.4, 'bridgeDark'], [2, 'stake']]) { ctx.strokeStyle = col(c, t); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-f * 2, -4.5); ctx.lineTo(f * 9, -4.5); ctx.stroke(); }
    for (const [w, c] of [[3, 'bridgeDark'], [1.6, 'stakeLight']]) { ctx.strokeStyle = col(c, t); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(f * 5, -11.5); ctx.quadraticCurveTo(f * 10.5, -4.5, f * 5, 2.5); ctx.stroke(); }
    ctx.strokeStyle = col('stakeLight', t); ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(f * 5, -11.5); ctx.lineTo(f * (4 - pull), -4.5); ctx.lineTo(f * 5, 2.5); ctx.stroke();
    ctx.fillStyle = col('helm', t);
    ctx.beginPath(); ctx.moveTo(f * 12.5, -4.5); ctx.lineTo(f * 8.5, -6.3); ctx.lineTo(f * 8.5, -2.7); ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }
  const long = path === 'longbow' ? C.longbow : 1;
  oval(ctx, 0, -2.5, 3.2, 3.4, col('guard', t)); // shoulders
  oval(ctx, 0, -7.4, 2.2, 2.2, col('skin', t));
  oval(ctx, -f * 0.4, -8.4, 2.6, 1.9, col('hood', t)); // hood
  // The bow on the facing side: a curve, the string pulled back by `draw`.
  const bx = f * 4; const by = -5; const half = 5 * long;
  const pull = pose.draw * C.pull;
  ctx.strokeStyle = col('trunk', t); ctx.lineWidth = long > 1 ? 1.5 : 1;
  ctx.beginPath(); ctx.moveTo(bx - f, by - half); ctx.quadraticCurveTo(bx + f * 2.2 * long, by, bx - f, by + half); ctx.stroke();
  ctx.strokeStyle = col('stakeLight', t); ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(bx - f, by - half); ctx.lineTo(bx - f - f * pull, by); ctx.lineTo(bx - f, by + half); ctx.stroke();
  if (pose.aim && pose.draw > 0.15) {
    ctx.strokeStyle = col('helm', t); ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(bx - f - f * pull, by); ctx.lineTo(bx + f * 3.5 * long, by); ctx.stroke();
  }
  ctx.restore();
}

// QA-Spaß 16.12.: at the start zoom the bowman is a few pixels – a fighting tower must read at a glance. A gold ring lies at
// its foot while it fights (it shot within one reload), a wave runs out of it on every shot, and a flash marks the shot on top.
const F = C.fight;

/** Seconds since this tower's last shot while it fights; -1 when it does not fight (day, no target, ruin, wall). */
export function fightSince(state, s) {
  const b = s.building;
  if (state.phase !== 'night' || !b || b.ruined || s.kind === 'wall' || !(b.cd > 0)) return -1;
  const def = buildingDef(b.type, b.level, b.path);
  if (!def.range || !def.interval) return -1;
  return Math.max(0, def.interval - b.cd);
}

/** The wave of one shot `since` seconds ago: out.grow (× ring radius, 0 at the shot) and out.fade (1 → 0); null when over. */
export function fightWave(since, out = { grow: 0, fade: 0 }) {
  const k = since / F.wave;
  if (!(k < 1)) return null;
  out.grow = F.grow * (1 - (1 - k) ** 3); // strong ease-out: the wave leaves fast and settles
  out.fade = 1 - k;
  return out;
}

const wave = { grow: 0, fade: 0 };

/** The ring at the foot of a fighting tower (ground layer, before the buildings): line width never under `minScreen` px. */
export function drawFightRing(ctx, s, since, z) {
  const rx = F.rx * THEME.upgrade.scale[s.building.level]; const ry = rx * F.squash; const y = s.y + F.drop;
  ctx.strokeStyle = F.color;
  ctx.lineWidth = Math.max(F.width, F.minScreen / z);
  ctx.globalAlpha = F.alpha;
  ctx.beginPath(); ctx.ellipse(s.x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  if (fightWave(since, wave)) {
    const g = 1 + wave.grow;
    ctx.globalAlpha = F.alpha * wave.fade;
    ctx.beginPath(); ctx.ellipse(s.x, y, rx * g, ry * g, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Where a tower shoots from in world units (the bowman's bow, else the top of the picture), scaled like drawBuilding. */
export function fightTop(s, out = { x: 0, y: 0 }) {
  const b = s.building;
  const scale = 1.12 * THEME.upgrade.scale[b.level];
  const crew = crewSpot(buildingSpriteName(b.type, b.path));
  const spot = crew ?? F.top[b.type] ?? F.top.other;
  // On an archer tower the flash sits at the bow (drawBowman: 5 px above the parapet, × C.scale).
  out.x = s.x + spot[0] * 64 * scale; out.y = s.y + (-5 + spot[1] * 64 - (crew ? 5 * C.scale : 0)) * scale;
  return out;
}

const top = { x: 0, y: 0 };

/** A short bright flash on top of the tower right after a shot (after the buildings, so no roof hides it). */
export function drawFightFlash(ctx, s, since, z) {
  if (!(since < F.flash)) return;
  const k = 1 - since / F.flash;
  fightTop(s, top);
  const r = Math.max(F.flashR, F.flashScreen / z) * (0.6 + 0.4 * k);
  ctx.fillStyle = F.color; ctx.globalAlpha = 0.45 * k;
  ctx.beginPath(); ctx.arc(top.x, top.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = F.core; ctx.globalAlpha = k;
  ctx.beginPath(); ctx.arc(top.x, top.y, r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

// The core is the player: it runs where the finger pulls, gathers light and takes hits.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { waveDef } from './waves.js';
import { value } from './mods.js';

const DT = 1 / CONFIG.tickRate, C = CONFIG.core, E = CONFIG.economy, EASE = CONFIG.guide.ease;
const { w: W, h: H } = CONFIG.field;

/** The finger pulls towards (x, y): a vector of length 0–1 (longer ones are cut). (0, 0) = let go. */
export function pull(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const d = Math.hypot(x, y), s = state.rt.stick, k = d > 1 ? 1 / d : 1;
  s.x = x * k; s.y = y * k;
  return true;
}

export function moveCore(state) {
  const { me, stick, m, inset } = state.rt;
  me.px = me.x; me.py = me.y;
  if (me.safe > 0) me.safe--;
  const v = C.speed * (1 + value(m, 'move')), k = stick.x || stick.y ? C.grip : C.stop;
  me.vx += (stick.x * v - me.vx) * k; me.vy += (stick.y * v - me.vy) * k;
  if (Math.abs(me.vx) + Math.abs(me.vy) < 2) me.vx = me.vy = 0; // it stands, it does not creep
  const lo = inset + C.edge;
  me.x = Math.min(W - lo, Math.max(lo, me.x + me.vx * DT));
  me.y = Math.min(H - lo, Math.max(Math.max(lo, C.top), me.y + me.vy * DT)); // the band under the numbers of the HUD stays free
}

const KINDS = Object.keys(CONFIG.enemies);
/** Damage at the core from an enemy of `type` at (x, y) – `bolt`: from its bolt. Returns false while the core is safe from the last hit. */
export function hitCore(state, hit, type, x, y, bolt = false) {
  const rt = state.rt, me = rt.me;
  if (me.safe > 0) return false;
  me.safe = Math.round(C.safe * CONFIG.tickRate);
  // The guided first run forgives: hits cost less in its first waves, and its first wave cannot be lost.
  const ease = state.intro && state.wave <= EASE.until ? EASE.hit : 1, floor = state.intro && state.wave === 1 ? 1 : 0;
  const dmg = Math.max(1, Math.round(hit * (waveDef(state.wave, state.danger).hit || 1) * (1 + CONFIG.hitGrowth * (state.wave - 1)) * ease - value(rt.m, 'armor')));
  if (!state.demo) {
    state.core.hp = Math.max(floor, state.core.hp - dmg);
    state.last.damage += dmg;
    state.last.by[type] = (state.last.by[type] || 0) + dmg;
    state.stats.by[type] = (state.stats.by[type] || 0) + dmg;
  }
  // The hit throws the pack back: there is always a way out.
  for (let i = 0; i < rt.top; i++) {
    const e = rt.enemies[i];
    if (e.alive && !CONFIG.enemies[e.type].boss && Math.hypot(e.x - me.x, e.y - me.y) < C.shove) e.kb = Math.round(C.shoveTime * CONFIG.tickRate);
  }
  emit('hitBy', x, y, KINDS.indexOf(type), bolt ? 1 : 0); // who it was (the picture shows its sign beside the number)
  emit('coreHit', me.x, me.y, Math.atan2(y - me.y, x - me.x), state.demo ? 0 : dmg); // the show match behind the title costs nothing
  return true;
}

function gain(state, val) {
  state.light += val;
  state.last.collected += val;
  state.stats.collected += val;
}

/** Light: near the core it is drawn in and taken; left alone it goes out. */
export function moveLight(state) {
  const rt = state.rt, me = rt.me, near = C.collect * (1 + value(rt.m, 'collect')), n2 = near * near;
  const fade = state.intro && state.wave === 1 ? Infinity : E.fade * CONFIG.tickRate; // the first light of the guided run waits
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (!s.alive) continue;
    s.px = s.x; s.py = s.y;
    const dx = me.x - s.x, dy = me.y - s.y, d2 = dx * dx + dy * dy;
    if (!s.pull) {
      if (d2 < n2) s.pull = C.pull;
      else { if (rt.waveTick - s.born > fade) s.alive = false; continue; }
    }
    const d = Math.sqrt(d2) || 1, step = s.pull * DT;
    s.pull += C.pullGrow * DT;
    if (d < C.take + step) { s.alive = false; gain(state, s.val); emit('collect', s.x, s.y, 0, s.val); continue; }
    s.x += (dx / d) * step; s.y += (dy / d) * step;
  }
}

/** End of a wave: everything that still lies on the field flies to the core. */
export function sweepLight(state) {
  const rt = state.rt;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (!s.alive) continue;
    s.alive = false; gain(state, s.val); state.last.swept += s.val; emit('sweep', s.x, s.y, 0, s.val);
  }
  // The first wave of the guided run always pays enough for a first card.
  if (state.intro && state.wave === 1 && state.last.collected < EASE.light) { const gift = EASE.light - state.last.collected; gain(state, gift); state.last.swept += gift; }
}

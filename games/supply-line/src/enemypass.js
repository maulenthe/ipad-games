// Code-Atlas (Scheibe 30, 13.12.): the enemies on the map – two passes (armoured on top), status signs (stunned,
// burning, etched), the acid ring and tag, the first-etched sign. From render.js; createEnemyPass(ctx, host) keeps
// the per-frame sets. host: { zoom() → camera zoom, cull (visible world rect), signs (render.js's plate sign queue, ART Z),
// smoke() → biome smoke colour }. Returns { drawEnemies(state, T, time), airIds } (airIds: living air enemies this
// frame, their shots aim at the lifted body – drawFx).
import { CONFIG } from './config.js';
import { THEME, biomeOf } from './theme.js';
import { t } from './i18n.js';
import { getMap, pointOnPath } from './sim/map.js';
import { drawEnemyShape, setEnemyLook } from './enemyview.js';
import { softPuff, airLift } from './fxview.js';
import { bar } from './gaugeview.js';
import { stampsOn } from './stamp.js';

const A = CONFIG.anim;
const TAU = Math.PI * 2;
/** ART F3: x offset of status sign k of n above an enemy of radius r (two signs sit side by side). */
const slotX = (n, k, r) => (n === 2 ? (k === 0 ? -0.5 : 0.5) * r : 0);
const trailPt = { x: 0, y: 0 }; // Probe „Sperrfeuer“: reused point of a tumble trail (no allocation per frame)

export function createEnemyPass(ctx, { zoom, cull, signs, smoke, smokeA }) {
  const shipSeen = new Map(); // ART B3.5: air ship id -> { x, dir } (heading of the bow)
  const hitIds = new Map(); // enemy id -> flash strength (reused every frame)
  const airIds = new Set(); // POLISH 5: ids of living air enemies this frame (their shots aim at the lifted body)
  const bossIds = new Set(); // ART T: a Durchschlag on a boss flashes longer (reused every frame)
  let vulnOn = false; // Probe „Säure zersetzt“: this map gives etched enemies +40 % damage (drawEnemies)

  function headingOf(e) {
    const last = shipSeen.get(e.id);
    let dir = last?.dir ?? 1;
    if (last && Math.abs(e.x - last.x) > 1e-3) dir = e.x > last.x ? 1 : -1;
    shipSeen.set(e.id, { x: e.x, dir });
    if (shipSeen.size > 64) shipSeen.clear();
    return dir;
  }

  function drawEnemies(state, T, time) {
    vulnOn = !!CONFIG.maps[state.mapId]?.acidVuln;
    hitIds.clear();
    airIds.clear();
    bossIds.clear();
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (CONFIG.enemies[e.type].air) airIds.add(e.id);
      if (CONFIG.enemies[e.type].boss) bossIds.add(e.id);
    }
    for (const f of state.fx) {
      if ((f.kind === 'shot' || f.kind === 'hit') && f.id !== undefined && f.grade !== 1 && !f.miss) { // ART T: a bounce never flashes
        const age = f.max - f.ttl;
        const dur = f.grade === 3 && bossIds.has(f.id) ? A.hitFlashBoss : A.hitFlash;
        if (age < dur) hitIds.set(f.id, Math.max(hitIds.get(f.id) ?? 0, 1 - age / dur));
      }
    }
    // QA 06.12. (Salzküste W12): armoured enemies (beetles, bosses) lie above the runners, so their armour reads;
    // the etched ring is the last layer over all enemies (the core of the acid probe).
    setEnemyLook({ air: biomeOf(getMap(state.mapId).look).air ?? null });
    drawEnemyPass(state, T, time, false);
    drawEnemyPass(state, T, time, true);
    setEnemyLook({ air: null });
    { // „Säure frisst Panzer“ (CEO-Ja 07.12.)
      for (const e of state.enemies) {
        if (e.hp <= 0 || !(e.corrosion?.remaining > 0) || !CONFIG.enemies[e.type].armor) continue;
        drawEtched(e.x * T, (e.y - airLift(e.type)) * T + Math.sin(time * 14 + e.id) * T * 0.03, CONFIG.enemies[e.type].radius * T, T, time + e.id);
      }
      for (const e of state.enemies) { // QA 06.12.: the tag „−3“ says what the ring means (one font set for all)
        if (e.hp <= 0 || !(e.corrosion?.remaining > 0) || !CONFIG.enemies[e.type].armor) continue;
        etchTag(e.x * T, (e.y - airLift(e.type)) * T + Math.sin(time * 14 + e.id) * T * 0.03, CONFIG.enemies[e.type].radius * T, T);
      }
    }
    if (vulnOn) vulnSign(state, T, time);
  }

  // QA 12.12. (Probe „Säure zersetzt“): the first etched enemy of a match (per state object) carries the sign once.
  const vulnSeen = { st: null, id: -1, until: 0 };
  function vulnSign(state, T, time) {
    const V = A.fx.status.etch.vuln;
    if (vulnSeen.st !== state) { vulnSeen.st = state; vulnSeen.id = -1; }
    let e = null;
    if (vulnSeen.id < 0) {
      e = state.enemies.find((f) => f.hp > 0 && f.corrosion?.remaining > 0);
      if (!e) return;
      vulnSeen.id = e.id; vulnSeen.until = time + V.sign;
    } else if (time < vulnSeen.until) e = state.enemies.find((f) => f.id === vulnSeen.id && f.hp > 0);
    if (!e) return;
    // ART Z (Art 13.12.): a plate sign above the enemy with a line to it, 13 px at every zoom
    signs.push({ text: `🧪 ${t('Geätzt: +{n} % Schaden', { n: Math.round(CONFIG.combat.acidVuln * 100) })}`, mark: '🧪', kind: 'good',
      x: e.x * T, y: (e.y - airLift(e.type)) * T, r: CONFIG.enemies[e.type].radius * T + V.lift * T, up: true, key: 'etched' });
  }

  /** One pass of drawEnemies: armoured = only enemies with armour (drawn on top), else only the others. */
  function drawEnemyPass(state, T, time, armoured) {
    for (const e of state.enemies) {
      if (e.hp <= 0 || !!CONFIG.enemies[e.type].armor !== armoured) continue;
      const r = CONFIG.enemies[e.type].radius * T;
      let x = e.x * T;
      let y = (e.y - airLift(e.type)) * T + Math.sin(time * 14 + e.id) * T * 0.03; // POLISH 5: air flies above its lane
      const tumble = e.shakenT > 0 ? A.fx.air.tumble.wob * T * Math.min(1, e.shakenT) : 0;
      if (tumble) { // Probe „Sperrfeuer“: a tumbling flyer rocks – now every bolt hits it
        x += Math.sin(time * A.fx.air.tumble.wobHz * TAU + e.id) * tumble;
        y += Math.cos(time * A.fx.air.tumble.wobHz * 1.7 * TAU + e.id) * tumble;
      }
      const m = r * 2.2 + T * 0.5; // Leistung: smoke, shield and bars stay inside this margin
      if (x + m < cull.x0 || x - m > cull.x1 || y + m < cull.y0 || y - m > cull.y1) continue;
      if (e.shield > 0) { // energy shield bubble, fades as it weakens
        ctx.globalAlpha = 0.35 + 0.65 * (e.shield / e.maxShield);
        ctx.fillStyle = THEME.shieldFill;
        ctx.strokeStyle = THEME.shieldRing;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (e.slowT > 0) softPuff(ctx, x, y, r * 2.2, smokeA(), smoke()); // smoke ("Rauch") around slowed enemies, soft (ART F1)
      const ship = e.type === 'airship';
      if (ship) setEnemyLook({ ship: headingOf(e) });
      else if (e.type === 'convoy') { // ART AK: the cart faces its way and leaves two ruts on the path
        setEnemyLook({ ship: headingOf(e) });
        drawRuts(state, e, T, y - e.y * T + r * 0.6);
      }
      if (tumble) { // the body tilts to and fro (trudeln)
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(time * A.fx.air.tumble.wobHz * TAU + e.id) * A.fx.air.tumble.tilt);
        ctx.translate(-x, -y);
      }
      if (tumble) setEnemyLook({ tumble: true }); // ART V1: grey cloth, blinking edge
      stampsOn(!tumble); // D3 Leistung, Scheibe 3: still body parts as stamps (enemyview.js); a tilted body draws vectors
      drawEnemyShape(ctx, e.type, x, y, r, time + e.id, hitIds.get(e.id) ?? 0);
      stampsOn(false);
      if (tumble) {
        setEnemyLook({ tumble: false });
        ctx.restore();
        // … and trails smoke over the flock: three puffs behind it on its flight line, the oldest the faintest
        const TB = A.fx.air.tumble;
        const map = getMap(state.mapId);
        for (let k = 1; k <= 3; k++) {
          pointOnPath(map, e.pos - (TB.gap * k * r) / T, trailPt, e.route);
          softPuff(ctx, x + (trailPt.x - e.x) * T, y + (trailPt.y - e.y) * T - r * 0.3 * k, r * TB.puff * (0.6 + 0.2 * k), TB.puffAlpha * (1 - k / 4), smoke());
        }
      }
      drawStatus(e, x, y, r, T, time);
      if (e.hp < e.maxHp) {
        const w = ship ? (CONFIG.anim.fx.air.shipBar * T) / 2 : Math.max(r, 10); // ART B3.5: ship bar 0.8 tiles
        bar(ctx, x - w, y - r - 8, w * 2, 4, e.hp / e.maxHp, THEME.hp, vulnOn && e.corrosion?.remaining > 0 ? A.fx.status.etch.vuln.rim : 0);
      }
      if (e.shield > 0 && e.shield < e.maxShield) {
        const w = Math.max(r, 10);
        bar(ctx, x - w, y - r - 13, w * 2, 3, e.shield / e.maxShield, THEME.shieldRing);
      }
    }
  }

  /**
   * ART AK2 (Art 16.12.): two ruts behind the supply wagon on its path, RUT.len tiles long, fading linearly to 0 –
   * in a column the wagon is found at a glance. dy: screen offset of the wheels below the path point (world px).
   */
  function drawRuts(state, e, T, dy) {
    const R = A.fx.ruts;
    const c = THEME.enemies.convoy;
    const map = getMap(state.mapId);
    pointOnPath(map, e.pos, trailPt, e.route);
    let px = trailPt.x;
    let py = trailPt.y;
    ctx.strokeStyle = c.track;
    ctx.lineWidth = Math.max(1, T * R.w);
    ctx.lineCap = 'round';
    for (let i = 1; i <= R.steps; i++) {
      const d = e.pos - (R.len * i) / R.steps;
      if (d < 0) break;
      pointOnPath(map, d, trailPt, e.route);
      const len = Math.hypot(trailPt.x - px, trailPt.y - py) || 1;
      const ox = (-(trailPt.y - py) / len) * R.gap;
      const oy = ((trailPt.x - px) / len) * R.gap;
      ctx.globalAlpha = c.trackA * (1 - (i - 0.5) / R.steps);
      ctx.beginPath();
      for (const k of [-1, 1]) {
        ctx.moveTo((px + k * ox) * T, (py + k * oy) * T + dy);
        ctx.lineTo((trailPt.x + k * ox) * T, (trailPt.y + k * oy) * T + dy);
      }
      ctx.stroke();
      px = trailPt.x; py = trailPt.y;
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  }

  /**
   * ART F3 „Zustände“ above the body (they never turn with it): stunned = 2 sparks circle, burning = 2 flickering
   * flames, etched = 3 rising bubbles. At most `status.max` signs, rank stunned > burning > etched.
   */
  function drawStatus(e, x, y, r, T, time) {
    const S = A.fx.status;
    const stun = e.stunT > 0;
    const burn = e.burnT > 0;
    const acid = e.corrosion?.remaining > 0;
    const n = Math.min(S.max, (stun ? 1 : 0) + (burn ? 1 : 0) + (acid ? 1 : 0));
    if (!n) return;
    let k = 0;
    const top = y - r - T * 0.12;
    if (stun) {
      const ox = slotX(n, k++, r);
      ctx.fillStyle = THEME.fx.arc;
      for (let i = 0; i < 2; i++) {
        const a = (time / S.stunTurn) * TAU + i * Math.PI;
        const sx = x + ox + Math.cos(a) * S.stunR * T;
        const sy = top + Math.sin(a) * S.stunR * T * 0.4;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.5, T * 0.035), 0, TAU); ctx.fill();
      }
    }
    if (burn && k < n) {
      const ox = slotX(n, k++, r);
      ctx.fillStyle = THEME.fx.impact;
      for (let i = 0; i < 2; i++) {
        const h = S.flame * T * (0.7 + 0.3 * Math.sin(time * S.flicker * TAU + i * 2.1 + e.id));
        const fx = x + ox + (i - 0.5) * T * 0.09;
        ctx.beginPath();
        ctx.moveTo(fx - T * 0.035, top + T * 0.03);
        ctx.quadraticCurveTo(fx, top - h * 1.4, fx + T * 0.035, top + T * 0.03);
        ctx.fill();
      }
    }
    if (acid && k < n) {
      const ox = slotX(n, k++, r);
      ctx.fillStyle = THEME.fx.acid;
      for (let i = 0; i < 3; i++) {
        const f = ((time + e.id * 0.13) / S.rise + i / 3) % 1;
        ctx.globalAlpha = 1 - f;
        ctx.beginPath(); ctx.arc(x + ox + (i - 1) * T * 0.06, top + T * 0.05 - f * T * 0.3, Math.max(1.2, S.bubble * T), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /**
   * Probe „Säure frisst Panzer“ (06.12.): an armoured enemy that is etched wears a broken acid ring – its armour
   * is open for every tower (sim/corrosion.js etchPierce). The pieces turn slowly, so the ring reads as „eaten“.
   */
  function drawEtched(x, y, r, T, time) {
    const E = A.fx.status.etch;
    const step = TAU / E.parts;
    const turn = time * E.turn;
    ctx.strokeStyle = THEME.fx.acid;
    ctx.lineWidth = Math.max(1.5, E.width * T);
    ctx.lineCap = 'round';
    for (let i = 0; i < E.parts; i++) {
      const a = turn + i * step;
      ctx.beginPath(); ctx.arc(x, y, r * E.ring, a, a + step * (1 - E.gap)); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  /** QA 06.12. (Probe „Säure frisst Panzer“): a small acid tag „−3“ (armour lost) upper right of the etched enemy. */
  function etchTag(x, y, r, T) {
    const G = A.fx.status.etch.tag;
    const fs = Math.max(T * G.font, G.minPx / zoom());
    const text = `−${CONFIG.combat.etchArmor}`;
    ctx.font = `800 ${Math.round(fs)}px ${THEME.font}`;
    const w = ctx.measureText(text).width + fs * G.pad * 2;
    const h = fs * 1.25;
    const tx = x + r * G.dx;
    const ty = y - r * G.dy;
    ctx.fillStyle = THEME.fx.acid;
    ctx.beginPath(); ctx.roundRect(tx - w / 2, ty - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = THEME.fx.acidInk;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, tx, ty + fs * 0.05);
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  }

  return { drawEnemies, airIds };
}

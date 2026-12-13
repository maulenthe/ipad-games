// Upgrade moments on the map (Code-Atlas, from render.js): the tower stage burst (SL-026, ART F4/P2), the depot/HQ
// way stage (ART S3) and the Meisterstück glow and buy ring (ART J2). Keeps its own memory of what it has seen.
import { CONFIG } from './config.js';
import { THEME, tint } from './theme.js';
import { towerStats, tiersOf } from './sim/towers.js';
import { ROMAN_TIER } from './sitemarks.js';
import { t } from './i18n.js';

const A = CONFIG.anim;
const TAU = Math.PI * 2;
const easeOut = (x) => 1 - (1 - x) * (1 - x) * (1 - x);

/** look = { zoom() → camera zoom of this frame, lamp() → net light colour of the biome }. */
export function createUpgradeFx(ctx, { zoom, lamp }) {
  const upgraded = new Map(); // SL-026: tower id -> { ups: [p0, p1], at, path, tier } – the upgrade "wow" plays once
  const branchSeen = new Map(); // ART S3: depot/HQ id -> { level, at }
  /** ART S3: a depot/HQ stage on its way just bought – { p, tier } for upgradeBurst, else null. */
  function branchUp(b, now) {
    let e = branchSeen.get(b.id);
    if (!e) { e = { level: b.level, at: -1e9 }; branchSeen.set(b.id, e); }
    if (b.level > e.level) e.at = now;
    e.level = b.level;
    const p = (now - e.at) / A.upgradeSeconds;
    return p >= 0 && p < 1 ? { p, tier: 3 } : null;
  }

  /** SL-026: { p (0..1), path, tier } while a tower's upgrade animation runs, else null. */
  function upgradeAnim(b, now) {
    const ups = tiersOf(b);
    let e = upgraded.get(b.id);
    if (!e) { e = { ups: [ups[0], ups[1]], at: -1e9, path: 0, tier: 0 }; upgraded.set(b.id, e); }
    if (ups[0] !== e.ups[0] || ups[1] !== e.ups[1]) {
      const path = ups[0] !== e.ups[0] ? 0 : 1;
      if (ups[path] > e.ups[path]) { e.at = now; e.path = path; e.tier = ups[path]; }
      e.ups[0] = ups[0]; e.ups[1] = ups[1];
    }
    const p = (now - e.at) / A.upgradeSeconds;
    return p >= 0 && p < 1 ? { p, path: e.path, tier: e.tier } : null;
  }

  /** ART J2: a pre-rendered warm glow under a Meisterstück with ammo (none under glow.minZoom). */
  let masterSprite = null;
  function masterGlow(b, cx, cy, s) {
    const G = THEME.socket.master.glow;
    if (zoom() < G.minZoom) return;
    const ts = towerStats(b);
    if (!((b.input?.[ts.ammo] ?? 0) >= ts.ammoPerShot)) return;
    if (!masterSprite) {
      masterSprite = document.createElement('canvas');
      masterSprite.width = masterSprite.height = 64;
      const g = masterSprite.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, tint(G.color, 1));
      gr.addColorStop(0.55, tint(G.color, 0.6));
      gr.addColorStop(1, tint(G.color, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }
    const r = s * G.r;
    ctx.globalAlpha = G.alpha;
    ctx.drawImage(masterSprite, cx - r, cy - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  /** ART J2 Kauf-Moment: a gold ring Ø 0.6 → 1.4 tiles in 0.5 s and 8 light-brass sparks, once. */
  function masterBuy(cx, cy, s, age) {
    const B = THEME.socket.master.buy;
    if (age >= B.life) return;
    const f = age / B.life;
    const e = easeOut(f);
    const r = s * (B.from + (B.to - B.from) * e);
    ctx.globalAlpha = B.alpha * (1 - f);
    ctx.strokeStyle = THEME.socket.master.ring;
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    if (zoom() >= A.fx.minZoom) {
      ctx.strokeStyle = THEME.socket.master.light;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < B.sparks; i++) {
        const a = (i / B.sparks) * TAU + Math.PI / 8;
        const r0 = r + s * 0.04;
        const r1 = r0 + s * B.spark * (1 - f);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /**
   * ART F4 „Ausbau“ (after the tower shape): the new brass parts flash once, 4 sparks fly off the socket rim,
   * stage III lights its signal lamp with a glow; the new stage rises above the tower as „Stufe II“.
   */
  function upgradeBurst(cx, cy, s, up, T) {
    const U = A.fx.upgrade;
    const rim = s * (up.tier >= 3 ? 0.45 : 0.42);
    ctx.save();
    const t0 = up.p * A.upgradeSeconds;
    if (t0 < U.drop) { // ART P2: the new socket part (a brass ring) drops onto the socket, ease-in
      const k = t0 / U.drop;
      ctx.globalAlpha = Math.min(1, k * 4);
      ctx.strokeStyle = THEME.fx.gear;
      ctx.lineWidth = Math.max(2, s * 0.07);
      ctx.beginPath(); ctx.arc(cx, cy - U.fall * T * (1 - k * k), rim - s * 0.03, 0, TAU); ctx.stroke();
      ctx.restore();
      return;
    }
    const age = t0 - U.drop; // everything below starts when the part lands
    if (up.tier >= 4) { ctx.save(); masterBuy(cx, cy, s, age); ctx.restore(); }
    if (age < U.pulse.life) { // ART P2: brass ring pulse r 0.6 → 1.0 tiles
      const f = age / U.pulse.life;
      ctx.globalAlpha = U.pulse.alpha * (1 - f);
      ctx.strokeStyle = THEME.fx.gear;
      ctx.lineWidth = Math.max(2, s * 0.05);
      ctx.beginPath(); ctx.arc(cx, cy, T * (U.pulse.r[0] + (U.pulse.r[1] - U.pulse.r[0]) * easeOut(f)), 0, TAU); ctx.stroke();
    }
    if (age < U.flash) {
      ctx.globalAlpha = 1 - age / U.flash;
      ctx.strokeStyle = THEME.fx.spark;
      ctx.lineWidth = Math.max(2, s * 0.08);
      ctx.beginPath(); ctx.arc(cx, cy, rim - s * 0.03, 0, TAU); ctx.stroke();
    }
    if (age < U.sparkLife && zoom() >= A.fx.minZoom) {
      const f = age / U.sparkLife;
      const e = easeOut(f);
      ctx.globalAlpha = 1 - f;
      ctx.strokeStyle = THEME.fx.spark;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < U.sparks; i++) {
        const a = (i / U.sparks) * TAU + Math.PI / 4;
        const r0 = rim + U.spark * T * e;
        const r1 = r0 + U.spark * T * 0.5 * (1 - f);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
    }
    if (up.tier >= 3 && age < U.lampLife) { // the signal lamp (4 o'clock) switches on with a glow
      const f = age / U.lampLife;
      const r = s * 0.39 - s * 0.02;
      ctx.globalAlpha = U.lampAlpha[0] + (U.lampAlpha[1] - U.lampAlpha[0]) * f;
      ctx.fillStyle = lamp();
      ctx.beginPath();
      ctx.arc(cx + Math.cos(Math.PI / 6) * r, cy + Math.sin(Math.PI / 6) * r, T * (U.lamp[0] + (U.lamp[1] - U.lamp[0]) * easeOut(f)) / 2, 0, TAU);
      ctx.fill();
    }
    const k = easeOut(up.p);
    ctx.globalAlpha = Math.min(1, (1 - up.p) * 1.6);
    ctx.font = `800 ${Math.round(s * 0.36)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ty = cy - s * (0.75 + k * 0.45);
    ctx.lineWidth = 4;
    ctx.strokeStyle = THEME.ink;
    const label = t('Stufe {n}', { n: ROMAN_TIER[up.tier] ?? up.tier });
    ctx.strokeText(label, cx, ty);
    ctx.fillStyle = up.path === 0 ? THEME.gold : THEME.icons.copperLight;
    ctx.fillText(label, cx, ty);
    ctx.restore();
  }

  return { branchUp, upgradeAnim, masterGlow, upgradeBurst };
}

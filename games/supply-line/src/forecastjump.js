// Ernte 07.12. (CEO-Review 08:45: „Die Vorschau nimmt dem Spieler die Entscheidung ab“; QA-Spaß: „kein Moment, in
// dem ich mich über meinen Bau freue“): the player decides, the forecast answers. After a build, an upgrade, research
// or a switch in the build phase the forecast of the same wave runs again. Its change in lives shows as a short pop
// at the building („+5 ♥ · Welle hält“) and as a badge in the preview head. Pure view data plus one canvas layer.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';

const HOLDS = t('Welle hält');
const SAVED = t('Partie gerettet');

/**
 * Change of forecast `next` against forecast `prev` of the same wave (sim/forecast.js forecastResult).
 * Returns { saved (lives, + = fewer lost), text („+5 ♥“), sub (null | „Welle hält“ | „Partie gerettet“), level ('up'|'down') }
 * or null when the lives do not change (or the waves differ).
 */
export function forecastJump(prev, next) {
  if (!prev || !next || prev.wave !== next.wave) return null;
  const a = Math.max(0, prev.lives ?? 0);
  const b = Math.max(0, next.lives ?? 0);
  const saved = a - b;
  if (!saved && prev.fatal === next.fatal) return quietJump(prev, next);
  const level = saved > 0 || (prev.fatal && !next.fatal) ? 'up' : 'down';
  const text = saved > 0 ? `+${saved} ♥` : saved < 0 ? `−${-saved} ♥` : level === 'up' ? '+♥' : '−♥';
  const sub = level !== 'up' ? whyDown(prev, next) : b === 0 ? HOLDS : prev.fatal && !next.fatal ? SAVED : null;
  return { saved, text, sub, level };
}

/**
 * QA 07.12. (Frostsee W8: „Der Pop nach dem Flak-Bau zeigt nichts“): the tower the player just built or upgraded
 * (id) stands the whole forecast wave empty (sim/forecast.js emptyIds) – the pop says so in red, with the ♥ change:
 * „+0 ♥ · Flak ohne Munition“. null when the tower gets its ammo (or id is not a tower).
 */
export function emptyJump(prev, next, id, type) {
  if (id == null || !prev || !next || prev.wave !== next.wave || !next.emptyIds?.includes(id)) return null;
  const saved = Math.max(0, prev.lives ?? 0) - Math.max(0, next.lives ?? 0);
  const text = saved > 0 ? `+${saved} ♥` : saved < 0 ? `−${-saved} ♥` : '+0 ♥';
  const tower = CONFIG.buildings[type]?.name ?? t('Turm');
  const sub = t('{tower} ohne Munition', { tower });
  return { saved, text, sub, badge: `${text} · ${sub}`, level: 'down' };
}

/** Dry share (%) of a forecast: 0 when the supply holds, null when unknown. */
const dryOf = (f) => (f.ok ? 0 : f.lost ?? null);

/** True when the towers of forecast next stand longer without ammo than in prev (at least 1 %). */
export function supplyWorse(prev, next) {
  const p = dryOf(prev) ?? 0;
  const n = dryOf(next) ?? 0;
  return n - p >= 1 || (prev.ok && !next.ok);
}

/** QA 07.12. (Salzküste W10): a real loss says why („braucht mehr Bolzen“), else null. */
function whyDown(prev, next) {
  if (!supplyWorse(prev, next)) return null;
  const g = next.ammo ?? next.demand?.good;
  const good = g ? CONFIG.goods[g]?.name ?? g : null;
  return good ? t('braucht mehr {good}', { good }) : null;
}

/**
 * QA 07.12. (Salzküste vor W10: „Ich bezahle 25 Gold, und der Pop sagt mir, dass ich ♥ verliere“): a build, an
 * upgrade or research only adds. When the forecast after it loses lives although the supply is not worse, the
 * difference is the noise of one simulated wave (other hit order, other spread) – not an effect of the build.
 * True for such a drop: the pop is the grey answer (quietJump), and the next change is measured from the better forecast.
 */
export function jumpNoise(prev, next) {
  if (!prev || !next || prev.wave !== next.wave || prev.fatal !== next.fatal) return false;
  const saved = Math.max(0, prev.lives ?? 0) - Math.max(0, next.lives ?? 0);
  return saved < 0 && !supplyWorse(prev, next);
}

/**
 * QA-Spaß 07.12. („Bauten, die nur Bolzen ändern, bekommen nie eine Antwort“): the lives stay the same – the pop names
 * the size that changed, in grey (level 'info'). First the production of the good the wave needs most („Bolzen
 * +60/min“), else the dry share in words („Bolzen 6 % seltener leer“). null when nothing measurable changed.
 */
export function quietJump(prev, next) {
  const needs = next.needs ?? prev.needs ?? {};
  const main = Object.keys(needs).reduce((m, g) => (m == null || needs[g] > needs[m] ? g : m), null);
  if (main && prev.made?.[main] != null && next.made?.[main] != null) {
    const d = next.made[main] - prev.made[main];
    if (Math.abs(d) >= CONFIG.forecastJump.minMade) {
      const good = CONFIG.goods[main]?.name ?? main;
      return { saved: 0, text: d > 0 ? t('{good} +{n}/min', { good, n: d }) : t('{good} −{n}/min', { good, n: -d }), sub: null, level: 'info' };
    }
  }
  const p = dryOf(prev);
  const n = dryOf(next);
  if (p == null || n == null || Math.abs(p - n) < 1) return null;
  // POLISH 4 (QA 07.12., „Ist +6 % gut oder schlecht?“): in words, with the good – „Bolzen 6 % seltener leer“.
  const what = (main && CONFIG.goods[main]?.name) ?? t('Türme');
  return { saved: 0, text: n < p ? t('{good} {n} % seltener leer', { good: what, n: p - n }) : t('{good} {n} % öfter leer', { good: what, n: n - p }), sub: null, level: 'info' };
}

/** A pop at tile spot { x, y } (or null: only the preview badge) from real time `now` (seconds). */
export function makeJumpPop(jump, spot, now) {
  if (!jump) return null;
  return { ...jump, x: spot?.x ?? null, y: spot?.y ?? null, stage: !!spot?.stage, at: now };
}

/** True while the badge of pop shows in the preview head (CONFIG.forecastJump.badgeSeconds). */
export function jumpBadgeOn(pop, now) {
  return !!pop && now - pop.at < CONFIG.forecastJump.badgeSeconds;
}

/**
 * Canvas layer (ctx with the camera transform of render.js): the pop rises CONFIG.forecastJump.rise tiles above the
 * building and fades out in the last third of CONFIG.forecastJump.seconds. Size in screen px (readable at every zoom).
 */
export function drawJumpPop(ctx, pop, T, zoom, now) {
  const J = CONFIG.forecastJump;
  if (!pop || pop.x == null) return;
  const age = now - pop.at;
  if (age < 0 || age >= J.seconds) return;
  const p = age / J.seconds;
  const alpha = p < 2 / 3 ? 1 : 1 - (p - 2 / 3) * 3;
  const pop0 = Math.min(1, age / J.popIn); // a short grow at the start
  const px = 1 / zoom;
  const x = pop.x * T;
  const y = (pop.y - J.lift - (pop.stage ? J.stageLift : 0) - J.rise * (1 - (1 - p) ** 2)) * T; // over „Stufe II“
  const size = J.fontPx * px * (0.7 + 0.3 * pop0) * (pop.level === 'info' ? J.infoScale : 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.font = `800 ${Math.round(size)}px ${THEME.font}`;
  ctx.lineWidth = J.outlinePx * px;
  ctx.strokeStyle = THEME.fx.jumpOutline;
  const color = pop.level === 'up' ? THEME.ok : pop.level === 'info' ? THEME.muted : THEME.danger;
  ctx.fillStyle = color;
  ctx.strokeText(pop.text, x, y);
  ctx.fillText(pop.text, x, y);
  if (pop.sub) {
    ctx.font = `700 ${Math.round(J.subPx * px)}px ${THEME.font}`;
    const sy = y + J.subPx * 1.25 * px;
    ctx.strokeText(pop.sub, x, sy);
    ctx.fillText(pop.sub, x, sy);
  }
  ctx.restore();
}

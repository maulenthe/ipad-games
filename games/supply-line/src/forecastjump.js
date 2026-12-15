// Ernte 07.12. (CEO-Review 08:45: „Die Vorschau nimmt dem Spieler die Entscheidung ab“; QA-Spaß: „kein Moment, in
// dem ich mich über meinen Bau freue“): the player decides, the forecast answers. After a build, an upgrade, research
// or a switch in the build phase the forecast of the same wave runs again. Its change in lives shows as a short pop
// at the building („+5 ♥ · Welle hält“) and as a badge in the preview head. Pure view data plus one canvas layer.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';
import { towerPower, towerStats } from './sim/towers.js';

const HOLDS = t('Welle hält');
const SAVED = t('Partie gerettet');

/**
 * Change of forecast `next` against forecast `prev` of the same wave (sim/forecast.js forecastResult).
 * Returns { saved (lives, + = fewer lost), text („+5 ♥“), sub (null | „Welle hält“ | „Partie gerettet“), level ('up'|'down') }
 * or null when the lives do not change (or the waves differ).
 */
export function forecastJump(prev, next, own = null) {
  if (!prev || !next || prev.wave !== next.wave) return null;
  const a = Math.max(0, prev.lives ?? 0);
  const b = Math.max(0, next.lives ?? 0);
  const saved = a - b;
  if (!saved && prev.fatal === next.fatal) return quietJump(prev, next, own);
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
  return { saved, text, sub, badge: `${text} · ${sub}`, level: 'down', type };
}

/**
 * POLISH (QA 15.12., Gletscher W9: head „+0 ♥ · Flak ohne Munition“, cause „Dampfmörser leer – Gießerei …“): the text of
 * the pop in the preview head. When forecast f names another empty tower as the cause, the head keeps only the ♥ change.
 */
export function jumpHead(pop, f) {
  // POLISH (QA 15.12., Gletscher W17): „✓ hält · +16 ♥“ read as 16 lives gained – the head says what the build saves.
  const text = pop.saved > 0 && !pop.badge ? t('{n} ♥ gerettet', { n: pop.saved }) : pop.text;
  if (!pop.badge) return text;
  return f?.empty?.type && f.empty.type !== pop.type ? text : pop.badge;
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
 * POLISH (QA 13.12., Polarnacht W19: „Ölpumpe → Bolzen 3 % seltener leer – passt nicht zu Öl“): the goods a producer
 * makes and every good made from them further down the chain (pump → oil, fireoil). Empty set for a type without recipe.
 */
export function feedsOf(type) {
  const goods = new Set(Object.keys(CONFIG.buildings[type]?.recipe?.out ?? {}));
  for (let grew = true; grew;) {
    grew = false;
    for (const d of Object.values(CONFIG.buildings)) {
      if (!d.recipe || !Object.keys(d.recipe.in).some((g) => goods.has(g))) continue;
      for (const g of Object.keys(d.recipe.out)) if (!goods.has(g)) { goods.add(g); grew = true; }
    }
  }
  return goods;
}

/** POLISH (QA 12.12.): Wirkung of the tower an upgrade action touches (call before the action), else null. */
export function upgradedPower(state, action) {
  if (action.type !== 'upgradeTower' && action.type !== 'upgradeSame') return null;
  const b = state.buildings.find((x) => x.id === action.id);
  return b && CONFIG.buildings[b.type]?.tower ? towerPower(towerStats(b)) : null;
}

/**
 * POLISH (QA 12.12. „Präzision I → Bolzen 1 % seltener leer, der Gewinn +69 % steht nirgends“; QA 13.12. Ölpumpe):
 * what the action itself did, for the grey pop (quietJump) – { text } after a tower upgrade, { goods } after a
 * producer build or upgrade, else null. power0: upgradedPower before the action.
 */
export function ownGain(state, action, result, power0) {
  if (power0 > 0) {
    const b = state.buildings.find((x) => x.id === action.id);
    const pct = b ? Math.round((towerPower(towerStats(b)) / power0 - 1) * 100) : 0;
    return pct > 0 ? { text: t('Wirkung +{n} %', { n: pct }) } : null;
  }
  if (action.type !== 'build' && action.type !== 'upgradeFactory') return null;
  const b = state.buildings.find((x) => x.id === (action.id ?? result?.id));
  return b && CONFIG.buildings[b.type]?.recipe ? { goods: feedsOf(b.type) } : null;
}

/**
 * QA-Spaß 07.12. („Bauten, die nur Bolzen ändern, bekommen nie eine Antwort“): the lives stay the same – the pop names
 * the size that changed, in grey (level 'info'). First the production of the good the wave needs most („Bolzen
 * +60/min“), else the dry share in words („Bolzen 6 % seltener leer“). null when nothing measurable changed.
 * own (POLISH, QA 12.12./13.12.): what the action itself did – { text } names a tower upgrade's own gain
 * („Wirkung +69 %“); { goods } (feedsOf) limits the answer to goods the producer feeds, so a pump never speaks for bolts.
 */
export function quietJump(prev, next, own = null) {
  if (own?.text) return { saved: 0, text: own.text, sub: null, level: 'info' };
  const all = next.needs ?? prev.needs ?? {};
  const needs = own?.goods ? Object.fromEntries(Object.entries(all).filter(([g]) => own.goods.has(g))) : all;
  if (own?.goods && !Object.keys(needs).length) return null;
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
  // QA 09.12. (Rostfluss, Leitstelle: „Bolzen 1 % seltener leer“): one per cent is the noise of one simulated wave.
  if (p == null || n == null || Math.abs(p - n) < CONFIG.forecastJump.minDry) return null;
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

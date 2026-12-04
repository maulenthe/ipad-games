// Map challenge = the third star of a campaign map (FEEDBACK Gesellschafter 2026-11-30, VISION §0.2).
// A challenge is a limit the player keeps for the whole match. Once broken it stays broken
// (state.challenge.broken), so building and then demolishing does not help.
// Kinds (CONFIG.maps[id].campaign.challenge):
//   { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' } – at most n buildings of this type at any time
//   { kind: 'maxTier', n: 2 }                 – no tower upgrade path above tier n
//   { kind: 'maxTowers', n: 12 }              – at most n towers at any time
//   { kind: 'maxGateLeak', n: 2 }             – no exit gate loses more than n lives (SL-057, map 10: no front breaks)
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';

/** Challenge of the match, or null (classic matches and maps without a challenge). */
export function challengeOf(state) {
  if (state.rules !== 'campaign') return null;
  return CONFIG.maps[state.mapId]?.campaign?.challenge ?? null;
}

/** Challenge of a map (campaign screen, before the start). */
export function mapChallenge(mapId) {
  return CONFIG.maps[mapId]?.campaign?.challenge ?? null;
}

/**
 * QA: toast that explains the challenge once the tutorial is over (the tutorial itself shows
 * none). null without a challenge.
 */
export function challengeIntro(state) {
  const c = challengeOf(state);
  if (!c) return null;
  const text = challengeText(c);
  return state.challenge?.broken
    ? t('★ Herausforderung dieser Karte: {text}. Diesmal ist sie verfehlt. Spiel die Karte noch einmal für den dritten Stern.', { text })
    : t('★ Herausforderung dieser Karte: {text}. Halte die Grenze bis zum Sieg, dann bekommst du den dritten Stern.', { text });
}

/** Player text of a challenge: "Höchstens 4 Depots". */
export function challengeText(c) {
  if (!c) return '';
  if (c.kind === 'maxBuilt') {
    const d = CONFIG.buildings[c.type];
    return t('Höchstens {n} {what}', { n: c.n, what: c.n === 1 ? d.name : c.plural ?? d.name });
  }
  if (c.kind === 'maxTier') return t('Kein Turm-Ausbau über Stufe {n}', { n: c.n });
  if (c.kind === 'maxTowers') return t('Höchstens {n} Türme', { n: c.n });
  if (c.kind === 'maxGateLeak') return t('Kein Tor verliert mehr als {n} ♥', { n: c.n });
  return '';
}

/** Building types sharing a max-built limit, including map-specific alternatives. */
function matchesLimit(c, type) {
  return c.type === type || (c.additionalTypes ?? []).includes(type);
}

/** Current value that the limit counts (depots, highest tier, towers). */
export function challengeValue(state, c) {
  if (!c) return 0;
  if (c.kind === 'maxBuilt') {
    let n = 0;
    for (const b of state.buildings) if (matchesLimit(c, b.type)) n++;
    return n;
  }
  if (c.kind === 'maxTier') {
    let n = 0;
    for (const b of state.buildings) {
      const u = b.ups;
      if (u) n = Math.max(n, u[0], u[1]);
    }
    return n;
  }
  if (c.kind === 'maxTowers') {
    let n = 0;
    for (const b of state.buildings) if (CONFIG.buildings[b.type]?.tower) n++;
    return n;
  }
  if (c.kind === 'maxGateLeak') return gateLeakMax(state);
  return 0;
}

/** SL-057: lives lost at the gate of exit route `route` (state.stats.gateLeak, filled by the enemy step). */
export function gateLeak(state, route) {
  return state.stats?.gateLeak?.[route] ?? 0;
}

/** SL-057: the most lives one gate has lost so far (0 without leaks). */
export function gateLeakMax(state) {
  let n = 0;
  for (const v of Object.values(state.stats?.gateLeak ?? {})) n = Math.max(n, v);
  return n;
}

/** SL-057: books lives lost at a gate and checks the challenge (called by the enemy step on every leak). */
export function recordGateLeak(state, route, lives) {
  if (lives <= 0) return;
  const by = (state.stats.gateLeak ??= {});
  by[route] = (by[route] ?? 0) + lives;
  stepChallenge(state);
}

/** Latches state.challenge.broken once the limit is exceeded. Call after every successful action. */
export function stepChallenge(state) {
  const c = challengeOf(state);
  if (!c) return false;
  state.challenge ??= { broken: false, wave: 0 };
  if (state.challenge.broken) return false;
  if (challengeValue(state, c) <= c.n) return false;
  state.challenge.broken = true;
  state.challenge.wave = state.wave;
  return true;
}

/**
 * QA 2026-12-01: how many more crossbows the challenge allows (advice for idle gold must not break the star).
 * Infinity without a limit on crossbows or when the challenge is already broken.
 */
export function crossbowRoom(state) {
  const c = challengeOf(state);
  if (!c || state.challenge?.broken) return Infinity;
  if (c.kind === 'maxTowers' || (c.kind === 'maxBuilt' && c.type === 'crossbow')) return Math.max(0, c.n - challengeValue(state, c));
  return Infinity;
}

/**
 * QA 2026-12-01: how many more towers of any type the challenge allows ("Höchstens 8 Türme").
 * 0 = the limit is reached: advice may only ask for upgrades. Infinity without a tower limit or when broken.
 */
export function towerRoom(state) {
  const c = challengeOf(state);
  if (!c || state.challenge?.broken || c.kind !== 'maxTowers') return Infinity;
  return Math.max(0, c.n - challengeValue(state, c));
}

/** Would this action break the challenge? (warning in the build and upgrade preview) */
export function wouldBreak(state, action) {
  const c = challengeOf(state);
  if (!c || state.challenge?.broken) return false;
  const now = challengeValue(state, c);
  if (action.type === 'build') {
    if (c.kind === 'maxBuilt' && matchesLimit(c, action.building)) return now + 1 > c.n;
    if (c.kind === 'maxTowers' && CONFIG.buildings[action.building]?.tower) return now + 1 > c.n;
  }
  if (action.type === 'upgradeTower' && c.kind === 'maxTier') return action.tier > c.n;
  return false;
}

/**
 * QA 2026-12-01 (Kupferschlucht): the limit on one build card, so the player sees the room before the choice.
 * { value, n, full } for a type the challenge counts ("Höchstens 4 Armbrüste": crossbow; "Höchstens 8 Türme": every
 * tower), else null. null without a challenge, for maxTier and once the challenge is broken.
 */
export function buildLimit(state, type) {
  const c = challengeOf(state);
  if (!c || state.challenge?.broken) return null;
  const counts = (c.kind === 'maxBuilt' && matchesLimit(c, type)) || (c.kind === 'maxTowers' && !!CONFIG.buildings[type]?.tower);
  if (!counts) return null;
  const value = challengeValue(state, c);
  return { value, n: c.n, full: value >= c.n };
}

/** HUD / goal card model: { text, value, n, broken, kind } or null. */
export function challengeStatus(state) {
  const c = challengeOf(state);
  if (!c) return null;
  return { text: challengeText(c), value: challengeValue(state, c), n: c.n, broken: !!state.challenge?.broken, kind: c.kind };
}

/** Short progress text: "3 von 4 Depots" / "höchste Stufe 1 von 2" / "Verfehlt in Welle 6". */
export function challengeProgress(st) {
  if (!st) return '';
  if (st.broken) return t('Verfehlt');
  if (st.kind === 'maxTier') return t('Höchste Stufe jetzt: {n}', { n: st.value });
  if (st.kind === 'maxGateLeak') return t('Schwächstes Tor: {n} von {max} ♥ verloren', { n: st.value, max: st.n });
  return t('Jetzt {n} von {max}', { n: st.value, max: st.n });
}

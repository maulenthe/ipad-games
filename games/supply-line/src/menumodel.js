// Code-Umbau (CEO 08.12., Code-Atlas, Scheibe 5): what the main menu and the campaign window show, as pure models
// from the match state and the meta save (main.js hands them to ui.js). No DOM, no state change.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { isOver } from './sim/state.js';
import { waveCount } from './sim/waves.js';
import { level } from './sim/difficulty.js';
import { recordText, recordOf, pointsOf } from './records.js';
import { campaignOrder, isMapUnlocked, nextMap, menuDifficulty, menuStars, starsOf, marksOf, livesForStar } from './campaign.js';
import { challengeText, mapChallenge } from './sim/challenge.js';

/** Map names for the campaign cards: who unlocks whom. */
export function mapName(id) { return CONFIG.maps[id]?.name ?? id; }

/** Result word of a finished match for the main menu. */
function lastResult(state) {
  if (state.endless) return t('Endlos');
  return state.phase === 'won' ? t('Sieg') : t('Niederlage');
}

/** The main menu: the running or finished match, the next map, the difficulty and its stars. */
export function titleModel(state, meta) {
  const total = waveCount(state);
  const l = level(menuDifficulty(meta));
  const running = !isOver(state) && (state.wave > 0 || state.buildings.length > 1);
  const wave = state.endless ? t('Welle {n}/∞', { n: state.wave }) : state.wave > 0 ? t('Welle {n}/{total}', { n: state.wave, total }) : t('vor Welle 1');
  // QA 07.12.: one „next map“ everywhere – the newest open front (as the Sieg-Fahrt), on every level.
  const next = nextMap(meta.stars, meta.best, l.id, meta.lastMap, true);
  return {
    cont: running ? `${mapName(state.mapId)} · ${wave} · ${level(state.difficulty).name}` : null,
    contMap: running ? state.mapId : null, // ART H2.5: the plan of the running map in „Weiterspielen“
    stageMap: running ? state.mapId : next, // ART H2.5: the menu shows the picture of this map's chapter
    // QA 2026-11-30: a finished match waits behind this button, never as a window over the menu.
    // POLISH 4: one short line – the difficulty only when it differs from the one of the main button.
    last: isOver(state) ? `${lastResult(state)} · ${mapName(state.mapId)} · ${wave}${state.difficulty !== l.id ? ` · ${level(state.difficulty).name}` : ''}` : null,
    next: { id: next, name: mapName(next) },
    again: state.phase === 'lost' && next === state.mapId, // QA 2026-12-03: after a defeat the same map is no „next map“
    first: !Object.keys(meta.stars ?? {}).length, // Erstspieler-Pass: „Spielen“ until the first victory – there is no „next“ map yet
    difficulty: l.id,
    diffName: l.name,
    // Erstspieler-Pass 2026-12-03: a newcomer sees one button („Spielen“) – no campaign yet.
    fresh: meta.tutorial !== 'done' && !Object.keys(meta.stars ?? {}).length && !Object.keys(meta.best ?? {}).length,
    stars: menuStars(meta.stars, l.id), // QA 2026-12-04: a first victory on Leicht shows its stars („· Leicht“)
  };
}

/** The campaign window: one card per map with its lock, stars, marks, challenge, length, records and points per level. */
export function campaignCards(meta) {
  const per = (f) => Object.fromEntries(CONFIG.difficulty.order.map((d) => [d, f(d)]));
  return campaignOrder().map((id, i, order) => ({
    id, name: CONFIG.maps[id].name, blurb: CONFIG.maps[id].blurb,
    unlocked: isMapUnlocked(meta.stars, meta.best, id),
    lockedBy: i > 0 ? mapName(order[i - 1]) : '',
    stars: per((d) => starsOf(meta.stars, id, d)),
    marks: per((d) => marksOf(meta.stars, id, d)),
    challenge: challengeText(mapChallenge(id)),
    waves: waveCount({ rules: 'campaign', mapId: id }), // SLC-003: what a victory brings (ui.js scorePreview)
    lives: per((d) => livesForStar(level(d).lives)),
    // UX-Pass U11: no record line before the first match (null = empty line).
    records: per((d) => { const r = recordOf(meta.best, id, d); return r ? recordText(r) : null; }),
    points: per((d) => pointsOf(recordOf(meta.best, id, d))), // SLC-003.2: best points
  }));
}

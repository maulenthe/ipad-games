// SL-025: boss announcement and entrance – pure data for the boss card (no DOM).
import { CONFIG } from './config.js';
import { isOver } from './sim/state.js';
import { waveCount, waveGroups } from './sim/waves.js';
import { t } from './i18n.js';

/**
 * Short facts of a boss for the card. hp (optional) comes first as a number (the UI formats it),
 * then armour, lives it costs and what it releases on death.
 */
export function bossFacts(type, hp = null) {
  const e = CONFIG.enemies[type];
  const facts = [];
  if (hp !== null) facts.push(Math.round(hp));
  if (e.armor) facts.push(t('Panzerung {n}', { n: e.armor }));
  facts.push(t('kostet {n} ♥', { n: e.leak }));
  if (e.spawnOnDeath) facts.push(t('lässt {what} frei', { what: e.spawnOnDeath.map(([k, n]) => `${n}× ${CONFIG.enemies[k].name}`).join(', ') }));
  return facts;
}

/** The boss of the next wave: { wave, type, facts } – or null (no boss, match over, no next wave). */
export function nextBoss(state) {
  const wave = state.wave + 1;
  if (isOver(state) || (wave > waveCount(state) && !state.endless)) return null;
  const g = waveGroups(wave, state).find((x) => CONFIG.enemies[x.type].boss);
  return g ? { wave, type: g.type, facts: [...bossFacts(g.type), t('Baue vor dem Ruf aus')] } : null;
}

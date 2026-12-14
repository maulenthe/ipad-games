// NK-151: what the goal box at the top shows, as rows of icon, label and short values (no DOM, testable).
import { CONFIG } from './config.js';
import { buildingNight, castleProjectLevel, lastNight } from './sim/campaign.js';
import { enemyHpFactor, endlessPressure, siegeInfo } from './sim/waves.js';
import { siteExists, terrainOf } from './sim/terrain.js';

const NB = ' ';
const num = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const pct = (n, what) => `+${num(n)}${NB}%${NB}${what}`;

/**
 * Rows for the goal box. Each row: { kind, icon, label, values: [text], alert? }.
 * The keep row also has { level, max, step, gains: [text] } and opens the keep window by day.
 */
export function goalRows(state, guiding = false) {
  const day = state.phase === 'day';
  const total = lastNight(state);
  const citadel = state.campaign === 'citadel';
  const level = castleProjectLevel(state);
  const rows = [];

  if (total === null) {
    rows.push({ kind: 'endless', icon: '🌙', label: 'Endlos', values: ['Überstanden: ' + num(state.night - 1)] });
    if (day || state.phase === 'night') {
      const next = state.night + 1;
      const pressure = 100 * endlessPressure(next);
      const tougher = Math.round(100 * (enemyHpFactor('endless', next) - 1));
      rows.push({ kind: 'forecast', icon: '⚔️', label: 'Nacht ' + next,
        values: pressure ? [pct(pressure, 'Gegner'), ...(tougher ? [pct(tougher, 'LP')] : [])]
          : ['Mehr Gegner ab Nacht ' + CONFIG.nights.endless.firstRampNight] });
    }
  }

  const siege = siegeInfo(state.campaign, state.night);
  if (siege) {
    rows.push({ kind: 'siege', icon: '⚔️', label: 'Belagerung', values: [pct(siege.grow, 'Gegner'), ...(siege.hp ? [pct(siege.hp, 'LP')] : [])] });
    if (siege.boss) {
      const tonight = siege.boss === state.night;
      rows.push({ kind: 'boss', icon: '💀', label: 'Endgegner', values: [tonight ? 'heute Nacht' : 'Nacht ' + siege.boss], alert: tonight });
    }
  }

  if (citadel) {
    const max = CONFIG.campaigns.citadel.targetLevel;
    const step = level === 0 ? 'Steinmetz an die Felsen' : level < max ? 'Burgbau am Steinmetz' : `Halte bis nach Nacht ${total}`;
    rows.push({ kind: 'keep', icon: '🏰', label: 'Burgbau', level, max, step, gains: [], values: [] });
  } else {
    // NK-091: by day the keep's next stage is the build goal of the long maps (bigger ground, room for a second ring).
    const growth = CONFIG.castle.buildGrowth;
    const income = CONFIG.castle.stageIncome;
    const goal = total !== null && day && !guiding && level < growth.length - 1
      && state.night >= CONFIG.castle.goalNight
      && buildingNight(state, 'mason') <= state.night && siteExists(terrainOf(state), 'mason');
    if (goal) {
      rows.push({ kind: 'keep', icon: '🏰', label: 'Burg', level, max: growth.length - 1, values: [],
        step: level ? 'Burgbau am Steinmetz' : 'Steinmetz an die Felsen',
        gains: [`🪙 +${income[level + 1] - income[level]} am Morgen`, `Baugebiet +${growth[level + 1] - growth[level]}`] });
    }
  }
  return rows;
}

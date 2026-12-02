// The guide lives in the meta slot; old campaigns remain playable.
import { CONFIG } from './config.js';

export function guideStep(meta) {
  return CONFIG.guide[meta.step];
}

export function advance(meta, event) {
  if (!guideStep(meta) || guideStep(meta).event !== event) return false;
  meta.step++;
  return true;
}

const citadelUnlock = 'citadel-unlocked';

export function campaignUnlocked(meta, campaign) {
  return campaign !== 'citadel' || meta.step >= CONFIG.guide.length ||
    meta.seen.includes(citadelUnlock) || Object.keys(CONFIG.difficulty).some(difficulty =>
      meta.records?.[`citadel:${difficulty}`] > 0);
}

export function restartGuide(meta) {
  if (campaignUnlocked(meta, 'citadel') && !meta.seen.includes(citadelUnlock)) meta.seen.push(citadelUnlock);
  meta.step = 0;
}

export function citadelGuide(state) {
  const quarry = state.regions.find(region => region.key === CONFIG.campaigns.citadel.targetRegion);
  if (quarry.owned) return 'Baue am Steinbruch einen Steinmetz.';
  if (state.slots.some(({ building }) => building?.type === 'barracks' && !building.ruined) ||
      state.troops.length >= CONFIG.conquest.cost[quarry.ring].troops) return 'Erobere Kronstein im Osten.';
  return 'Baue eine Kaserne für die Eroberung.';
}

export function buildTarget(state, building) {
  const road = state.paths[state.wave.attacks[0].pathId];
  const threat = road.pts[road.pts.length - 2];
  const slots = state.slots.filter(s => s.regionId === 0 && s.kind === 'build' && !s.building);
  const distance = s => Math.hypot(s.x - threat.x, s.y - threat.y);
  slots.sort((a, b) => distance(a) - distance(b));
  return building === 'archer' ? slots[0] : slots.at(-1);
}

export function firstTip(meta, id) {
  if (!meta.tips || meta.seen.includes(id)) return false;
  meta.seen.push(id);
  return true;
}

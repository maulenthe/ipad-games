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

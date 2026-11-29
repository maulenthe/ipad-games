import { CONFIG } from './config.js';

export function guideStep(meta) {
  return CONFIG.tutorial[meta.step];
}

export function matches(step, action) {
  if (action.type !== step.action) return false;
  return !step.building || (action.building === step.building && action.col === step.col && action.row === step.row);
}

export function holdClock(meta, state, dt) {
  return guideStep(meta) && state.phase === 'build' && state.countdown <= dt;
}

export function newTip(meta, text) {
  if (!meta.tips || !text || meta.seen.includes(text)) return false;
  meta.seen.push(text);
  return true;
}

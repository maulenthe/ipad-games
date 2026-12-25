// The guide lives in the meta slot; old campaigns remain playable.
import { CONFIG } from './config.js';
import { inspectSite } from './sim/placement.js';
import { pointOnPath } from './sim/map.js';

export function guideStep(meta) {
  return CONFIG.guide[meta.step];
}

export function advance(meta, event) {
  if (!guideStep(meta) || guideStep(meta).event !== event) return false;
  meta.step++;
  return true;
}

const citadelUnlock = 'citadel-unlocked';

const won = (meta, campaign) => Object.keys(CONFIG.difficulty).some(d => meta.records?.[`${campaign}:${d}`] > 0);

/** Kronland and Graupass are always open, every later map after the map before it (Steinkrone also after the guide). */
export function campaignUnlocked(meta, campaign) {
  const i = CONFIG.campaignOrder.indexOf(campaign);
  if (i < 2 || won(meta, campaign)) return true;
  return won(meta, CONFIG.campaignOrder[i - 1])
    || (i === 2 && (meta.step >= CONFIG.guide.length || meta.seen.includes(citadelUnlock)));
}

export function restartGuide(meta) {
  if (campaignUnlocked(meta, 'citadel') && !meta.seen.includes(citadelUnlock)) meta.seen.push(citadelUnlock);
  meta.step = 0;
}

const TAU = Math.PI * 2;

/** Nearest free site for a building around a point (spiral search), or null. */
export function findSite(state, type, near, maxR = 220) {
  for (let r = 0; r <= maxR; r += 12) {
    for (let a = 0; a < 24; a++) {
      const { site } = inspectSite(state, type, near.x + Math.cos(a / 24 * TAU) * r, near.y + Math.sin(a / 24 * TAU) * r);
      if (site) return site;
    }
  }
  return null;
}

/** Where the attacked road meets the village: the place for walls and towers. */
export function roadFront(state) {
  const road = state.paths[state.wave.attacks[0].pathId];
  return pointOnPath(road, road.length - CONFIG.placement.frontDistance);
}

/** The spot the guide marks: a tower beside the attacked road, a house on the far side of the keep. */
export function buildTarget(state, building) {
  const front = roadFront(state);
  if (building !== 'archer') return findSite(state, building, { x: -front.x * 0.6, y: -front.y * 0.6 });
  return findSite(state, building, { x: front.x - front.uy * 80 + front.ux * 40, y: front.y + front.ux * 80 + front.uy * 40 });
}

export function firstTip(meta, id) {
  if (!meta.tips || meta.seen.includes(id)) return false;
  meta.seen.push(id);
  return true;
}

/**
 * QA 16.12.: the guide card never covers the control or the site its step names.
 * Rects in screen pixels; `card` is the card at its home place. Returns how far the card moves up (0 = stays),
 * at most so far that its top stays `gap` below the screen top.
 */
export function guideLift(card, target, gap) {
  if (!target || card.right <= target.left || card.left >= target.right
    || card.bottom <= target.top || card.top >= target.bottom) return 0;
  return Math.max(0, Math.min(card.bottom - target.top + gap, card.top - gap));
}

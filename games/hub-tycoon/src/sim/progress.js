// Passenger milestones: praise, a cash bonus and – in a new airline – the next tool.
// One ladder decides when a system appears, so the first minutes only need three verbs:
// connect, set aircraft, expand. Pure, no DOM.
import { CONFIG } from '../config.js';
import { rulesFor } from './rules.js';
import { int, money } from './format.js';
import { chapterRestriction } from './scenarios.js';

const LADDER = CONFIG.milestones;
// Campaign chapters name fewer features than the ladder. Map each ladder feature to its chapter feature.
const CHAPTER_FEATURE = { hubs: 'airports', development: 'airports' };

/** `gated` is true for a new free game. Chapters and old saves receive bonuses, but their tools are open. */
export function createProgress(delivered = 0, gated = false) {
  return { milestone: LADDER.filter(step => delivered >= step.passengers).length, gated };
}

export function nextMilestone(state) {
  if (!state.progress) return null;
  const step = LADDER[state.progress.milestone];
  if (!step) return null;
  const from = LADDER[state.progress.milestone - 1]?.passengers ?? 0;
  return { ...step, from, delivered: state.stats.delivered };
}

function milestoneFor(feature) {
  return LADDER.findIndex(step => step.unlock === feature);
}

/** Passengers at which a gated tool of a new free game opens, or null if the ladder does not hold it back. */
export function featureThreshold(state, feature) {
  const progress = state.progress;
  if (!progress?.gated) return null;
  const index = milestoneFor(feature);
  return index < 0 || progress.milestone > index ? null : LADDER[index].passengers;
}

/** German reason why a tool is not available yet, or null. */
export function featureRestriction(state, feature) {
  const chapter = chapterRestriction(state, CHAPTER_FEATURE[feature] ?? feature);
  if (chapter) return chapter;
  const threshold = featureThreshold(state, feature);
  return threshold === null ? null : 'Kommt bei ' + int(threshold) + ' Passagieren.';
}

export function featureUnlocked(state, feature) {
  return featureRestriction(state, feature) === null;
}

/**
 * Pay every milestone that the delivered passengers have reached.
 * Returns the reached steps (the caller turns them into events).
 */
export function recordMilestones(state) {
  const progress = state.progress;
  if (!progress) return [];
  const reached = [];
  while (progress.milestone < LADDER.length && state.stats.delivered >= LADDER[progress.milestone].passengers) {
    const step = { ...LADDER[progress.milestone], reward: milestoneReward(state, LADDER[progress.milestone]) };
    progress.milestone += 1;
    state.cash += step.reward;
    state.week.bonus = (state.week.bonus ?? 0) + step.reward;
    reached.push(step);
  }
  return reached;
}

/** A hard chapter pays a smaller share of every milestone (`rules.rewardShare`), down to praise only. */
export function milestoneReward(state, step) {
  return Math.round(step.reward * (rulesFor(state)?.rewardShare ?? 1));
}

export function milestoneText(step, gated) {
  const news = gated && step.unlock ? ' ' + CONFIG.unlockNews[step.unlock] : '';
  return step.title + (step.reward ? ' · +' + money(step.reward) : '') + '. ' + step.praise + news;
}

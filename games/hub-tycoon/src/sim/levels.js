// Career: levels, stars and access. Pure, no DOM.
import { CONFIG } from '../config.js';

export const LEVELS = CONFIG.levels;

export const levelById = (id) => (id === CONFIG.intro.id ? CONFIG.intro : LEVELS.find((level) => level.id === id) ?? null);

/** Stars of a won level from the highest ring of the whole level (0–1). */
export function starsFor(peak) {
  if (peak < CONFIG.stars.three) return 3;
  return peak < CONFIG.stars.two ? 2 : 1;
}

/** Repair the stored career: unknown or missing values become a fresh start, earned stars stay. */
export function cleanCareer(meta) {
  const stars = {};
  for (const level of LEVELS) {
    const n = Math.floor(Number(meta?.stars?.[level.id]));
    if (n > 0) stars[level.id] = Math.min(3, n);
  }
  let open = Number.isInteger(meta?.unlockedScenario) ? meta.unlockedScenario : 0;
  LEVELS.forEach((level, i) => { if (stars[level.id]) open = Math.max(open, i + 1); });
  const tips = {};
  for (const id of Object.keys(CONFIG.tips)) if (meta?.tips?.[id]) tips[id] = true;
  // Who holds a star has flown before: the guided flight is behind them.
  // fast: the player left the game at double speed and finds it so again.
  return { stars, unlockedScenario: Math.max(0, Math.min(LEVELS.length - 1, open)), learned: Boolean(meta?.learned) || open > 0, tips, fast: Boolean(meta?.fast),
    // intro: sentences of the guided flight that were already said (ids of CONFIG.guide.steps)
    intro: (Array.isArray(meta?.intro) ? meta.intro : []).filter((id) => Object.hasOwn(CONFIG.guide.steps, id)) };
}

/** Career after a won level. */
export function recordWin(career, id, stars) {
  return cleanCareer({ ...career, stars: { ...career.stars, [id]: Math.max(career.stars[id] ?? 0, stars) } });
}

/** Input of the career screen: levels in order, and the id of the next one to play. */
export function careerLevels(career) {
  const levels = LEVELS.map((level, i) => ({
    id: level.id, goal: level.goal, stars: career.stars[level.id] ?? 0,
    done: Boolean(career.stars[level.id]), open: i <= career.unlockedScenario,
  }));
  const next = levels.find((level) => level.open && !level.done);
  return { levels, next: next?.id ?? null, done: levels.filter((level) => level.done).length, stars: levels.reduce((n, level) => n + level.stars, 0) };
}

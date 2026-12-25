// Career: levels, stars and access. Pure, no DOM.
import { CONFIG } from '../config.js';

export const LEVELS = CONFIG.levels;

export const levelById = (id) => LEVELS.find((level) => level.id === id) ?? null;
export const levelIndex = (id) => LEVELS.findIndex((level) => level.id === id);

/** One sentence per level. */
export const goalText = (level) => `Bringe ${level.goal} Reisende ans Ziel`;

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
  return { stars, unlockedScenario: Math.max(0, Math.min(LEVELS.length - 1, open)), learned: Boolean(meta?.learned) };
}

/** Career after a won level. */
export function recordWin(career, id, stars) {
  return cleanCareer({ ...career, stars: { ...career.stars, [id]: Math.max(career.stars[id] ?? 0, stars) } });
}

/** Input of the career screen: levels in order, and the id of the next one to play. */
export function careerLevels(career) {
  const levels = LEVELS.map((level, i) => ({
    id: level.id, title: level.title, goal: goalText(level), stars: career.stars[level.id] ?? 0,
    done: Boolean(career.stars[level.id]), open: i <= career.unlockedScenario,
  }));
  return { levels, next: (levels.find((level) => level.open && !level.done) ?? levels.at(-1)).id };
}

// Spielgefühl 2026-12-01 (moved out of main.js, Code-Atlas Scheibe 38): the wave preview marks enemy types the match
// has not met yet („neu“) and known types in far greater numbers („mehr“), each with its one line (traits + counter).
// createFreshMarks(host) → { mark(items) → items }
//   host: { state: () => state, advise: () => enemyAdvise(…) of this frame }
import { newEnemyTypes, surgeTypes } from './sim/waves.js';
import { threatLine } from './hints.js';

export function createFreshMarks(host) {
  let of = null;
  let wave = -1;
  let fresh = [];
  let surge = [];
  return {
    mark(items) {
      const state = host.state();
      if (of !== state || wave !== state.wave) { // cached per wave
        of = state; wave = state.wave; fresh = newEnemyTypes(state.wave + 1, state);
        surge = surgeTypes(state.wave + 1, state); // Ernte 08.12.: a known type in far greater numbers („mehr“)
      }
      let advise;
      for (const it of items) {
        if (fresh.includes(it.type)) it.fresh = true;
        else if (surge.includes(it.type)) it.surge = true;
        else continue;
        advise ??= host.advise();
        it.line = threatLine(state, it.type, advise, !!it.surge);
      }
      return items;
    },
  };
}

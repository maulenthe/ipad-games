// Bot play styles for the depot switch (Balance 10.12.): Arsenal at a tower cluster, early wave call.
import { CONFIG } from '../src/config.js';
import { centerOf, netRadius } from '../src/sim/network.js';

/** Way for playBot({ way }): Arsenal (1) at a depot with ≥ 3 towers in its radius, else Umschlag (0). */
export function arsenalAtCluster(s, d) {
  const c = centerOf(d);
  const r = netRadius(s, d);
  const near = s.buildings.filter((b) => CONFIG.buildings[b.type].tower && Math.hypot(centerOf(b).x - c.x, centerOf(b).y - c.y) <= r);
  return near.length >= 3 ? 1 : 0;
}

/** For playBot({ each }): from wave 3 on, start the next wave with 15 s of the countdown left. */
export function callEarly(s, applyAction) {
  if (s.phase === 'build' && s.wave >= 2 && s.countdown <= 15) applyAction(s, { type: 'startWave' });
}

// Compare the first ten minutes with the existing active and passive strategies.
import { playMinutes } from './bots.js';

for (const seed of [1, 7, 23]) {
  for (const strategy of ['passive', 'active']) {
    const { state, cashByMinute, log, first } = playMinutes({ strategy, seed, seconds: 600 });
    console.log(JSON.stringify({ seed, strategy, cashByMinute, delivered: state.stats.delivered,
      routes: state.routes.length, planes: state.planes.length, reputation: state.reputation,
      decisions: log.length, first }));
  }
}

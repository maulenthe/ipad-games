// Reproducible comparison of a passive and an actively expanded Europanetz.
import { playMinutes } from './bots.js';

for (const seed of [1, 3, 7]) {
  for (const strategy of ['passive', 'settled', 'active']) {
    const { state, cashByMinute, log } = playMinutes({ mode: 'network', strategy, seed, seconds: 960 });
    console.log(JSON.stringify({ seed, strategy, delivered: state.stats.delivered, stars: state.over?.stars,
      routes: state.routes.length, planes: state.planes.length, cashByMinute, actions: log.length }));
  }
}

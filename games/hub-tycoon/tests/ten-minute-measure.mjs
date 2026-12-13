// Compare the first ten minutes with the existing active and passive strategies.
import { playMinutes } from './bots.js';

for (const seed of [1, 7, 23]) {
  for (const strategy of ['passive', 'active']) {
    const { state, cashByMinute, log, first } = playMinutes({ strategy, seed, seconds: 600 });
    const decisionTimes = [...new Set(log.map(action => action.t))];
    const gaps = decisionTimes.map((time, index) => time - (decisionTimes[index - 1] ?? 0));
    gaps.push(600 - (decisionTimes.at(-1) ?? 0));
    console.log(JSON.stringify({ seed, strategy, cashByMinute, delivered: state.stats.delivered,
      routes: state.routes.length, planes: state.planes.length, reputation: state.reputation,
      decisions: decisionTimes.length, longestGapSeconds: Math.max(...gaps), first }));
  }
}

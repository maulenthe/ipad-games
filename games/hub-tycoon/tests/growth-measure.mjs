// Baseline for the growth feedback: strategies are different, not a controlled route comparison.
import { playMinutes } from './bots.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { CONFIG } from '../src/config.js';

for (const seed of [1, 7, 23]) {
  for (const strategy of ['passive', 'settled', 'active']) {
    const run = playMinutes({ strategy, seed, seconds: 1800 });
    const s = run.state;
    console.log(JSON.stringify({ seed, strategy, day: s.day, cashByMinute: run.cashByMinute,
      companyValue: companyValueBreakdown(s).total, cash: s.cash, reputation: s.reputation,
      routes: s.routes.length, planes: s.planes.length, delivered: s.stats.delivered, over: s.over }));
  }
}

// A displayed week is seven displayed days, each of which is daysPerWeek simulation days.
const yearSeconds = 52 * 7 * CONFIG.time.daysPerWeek * CONFIG.time.secondsPerDay;
for (const seed of [1, 7, 23]) {
  for (const strategy of ['passive', 'settled', 'active']) {
    const run = playMinutes({ strategy, seed, seconds: yearSeconds });
    const s = run.state;
    console.log(JSON.stringify({ period: '52 displayed weeks', seed, strategy,
      simulatedDays: s.day, companyValue: companyValueBreakdown(s).total, cash: s.cash,
      reputation: s.reputation, routes: s.routes.length, planes: s.planes.length,
      delivered: s.stats.delivered, over: s.over }));
  }
}

// Reproduce the month report discrepancy using the actual settlement.
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { weekSettlement } from './funded.js';

const state = createState(2);
state.week.bonus = 10_000;
state.cash += state.week.bonus;
state.day = CONFIG.time.daysPerWeek;
weekSettlement(state);
console.log(JSON.stringify({ bonus: state.lastWeek.bonus, dailyProfit: state.lastWeek.profit,
  monthProfit: state.year.revenue + state.year.bonus - state.year.costs }));

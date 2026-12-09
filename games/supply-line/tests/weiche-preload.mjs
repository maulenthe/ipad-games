// Measurement (SL-Lead 09.12., Depot-Weiche Scheibe 2): run a held-back map's own tests with the Weiche.
// WAYS=bergpass [NO3=1] node --import ./tests/weiche-preload.mjs --test $(grep -l "'bergpass'" tests/*.test.js)
// WAYS: maps added to CONFIG.depotBranches; NO3=1: the ways stop at stage II (stage III needs „Depot III“).
// Slow: one map with all its test files takes 5–10 minutes on 2 cores – run one map at a time, in the background.
import { CONFIG } from '../src/config.js';

const add = (process.env.WAYS ?? '').split(',').filter(Boolean);
if (Array.isArray(CONFIG.depotBranches)) CONFIG.depotBranches.push(...add);
if (process.env.NO3) for (const w of CONFIG.buildings.depot.branches) w.tiers[1].tech = 'depot3';

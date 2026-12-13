// Measurement (SL-Lead 12.12., HQ mit Weiche, rollout): run map tests with the HQ ways on more maps.
// HQ=all|kupferschlucht,… node --import ./tests/hq-weiche-preload.mjs --test tests/kupferschlucht.test.js
// ZH=1: every HQ upgrade of the bots takes the Zeughaus (the ways swap places) – a lesson must not fall to it.
import { CONFIG } from '../src/config.js';

const add = process.env.HQ ?? '';
if (add === 'all') CONFIG.hqBranches = 'all';
else if (Array.isArray(CONFIG.hqBranches)) CONFIG.hqBranches.push(...add.split(',').filter(Boolean));
if (process.env.ZH) CONFIG.buildings.hq.branches.reverse();

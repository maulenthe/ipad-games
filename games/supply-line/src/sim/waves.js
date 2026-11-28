// Wave flow: build phase (countdown) -> wave (spawns) -> bonus -> build phase ... -> victory.
import { CONFIG } from '../config.js';
import { spawnEnemy } from './combat.js';

const W = CONFIG.waves;

export function waveCount() {
  return W.list.length;
}

export function waveBonus(num) {
  return W.bonusBase + W.bonusPerWave * num;
}

export function startWave(state) {
  if (state.phase !== 'build') return false;
  const num = state.wave + 1;
  const spec = W.list[num - 1];
  if (!spec) return false;
  const queue = [];
  for (const g of spec.groups) {
    for (let i = 0; i < g.count; i++) queue.push({ t: g.delay + i * g.interval, type: g.type });
  }
  queue.sort((a, b) => a.t - b.t);
  state.wave = num;
  state.phase = 'wave';
  state.waveTime = 0;
  state.spawnQueue = queue;
  state.waveHp = spec.hp;
  state.countdown = 0;
  return true;
}

export function stepWaves(state, dt) {
  if (state.phase === 'build') {
    state.countdown -= dt;
    if (state.countdown <= 0) startWave(state);
    return;
  }
  if (state.phase !== 'wave') return;
  state.waveTime += dt;
  const q = state.spawnQueue;
  let n = 0;
  while (n < q.length && q[n].t <= state.waveTime) { spawnEnemy(state, q[n].type, state.waveHp); n++; }
  if (n) q.splice(0, n);
}

/** Called after enemies moved: ends the wave or the game. */
export function checkWaveEnd(state) {
  if (state.lives <= 0) { state.phase = 'lost'; return; }
  if (state.phase !== 'wave' || state.spawnQueue.length || state.enemies.length) return;
  const bonus = waveBonus(state.wave);
  state.gold += bonus;
  state.lastBonus = bonus;
  if (state.wave >= waveCount()) { state.phase = 'won'; return; }
  state.phase = 'build';
  state.countdown = W.buildSeconds;
}

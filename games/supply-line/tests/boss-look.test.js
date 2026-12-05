// ART E3 Boss-Auftritt (Art 05.12.): the boss bar shows every living boss (at most 3) with its HP without a tap, a
// fallen boss stays one moment as „besiegt“; bosses have a heavy shadow and a metal rim (no other enemy has one),
// the leviathan a crest of 3 spikes, the colossus 3 plates across.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { bossBar } from '../src/boss.js';
import { drawEnemyShape } from '../src/render.js';

/** A canvas context that records the fill colour of every fill() and the moveTo calls of the current path. */
function recCtx() {
  const fills = [];
  let moves = 0;
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1 }, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'fill') return () => fills.push({ color: o.fillStyle, alpha: o.globalAlpha, moves });
      if (k === 'beginPath') return () => { moves = 0; };
      if (k === 'moveTo') return () => { moves++; };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { ctx, fills };
}

test('boss bar: all living bosses with HP, at most barMax, in spawn order', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.enemies.length = 0;
  for (const type of ['colossus', 'runner', 'leviathan', 'colossus', 'colossus']) spawnEnemy(s, type, 1);
  const seen = new Set();
  const m = bossBar(s, seen);
  assert.equal(m.list.length, CONFIG.anim.boss.barMax);
  assert.deepEqual(m.list.map((b) => b.type), ['colossus', 'leviathan', 'colossus']);
  assert.ok(m.list.every((b) => b.frac === 1 && b.hp > 0));
  assert.equal(m.first.type, 'colossus');
  assert.equal(seen.size, 3);
});

test('boss bar: a fallen boss is „gone, fallen“, a boss that broke through is „gone“ only', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.enemies.length = 0;
  spawnEnemy(s, 'colossus', 1);
  spawnEnemy(s, 'leviathan', 1);
  const seen = new Set();
  bossBar(s, seen);
  const [col, lev] = s.enemies;
  damageEnemy(s, col, 1e6, null, 99); // killed: death effect with its id
  s.enemies = s.enemies.filter((e) => e !== lev && e.hp > 0 && CONFIG.enemies[e.type].boss); // leviathan leaked
  const m = bossBar(s, seen);
  assert.deepEqual(m.gone.sort((a, b) => a.id - b.id), [{ id: col.id, fallen: true }, { id: lev.id, fallen: false }]);
  assert.equal(m.list.length, 0);
  assert.equal(m.first, null);
  assert.equal(bossBar(s, seen).gone.length, 0, 'reported once');
});

test('boss body: heavy shadow, dark contour, metal rim; the leviathan has a crest of 3 spikes', () => {
  const T = CONFIG.world.tile;
  for (const type of ['colossus', 'leviathan']) {
    const { ctx, fills } = recCtx();
    drawEnemyShape(ctx, type, 100, 100, CONFIG.enemies[type].radius * T);
    const colors = fills.map((f) => f.color);
    assert.equal(fills[0].color, THEME.boss.shadow.color, `${type}: shadow first`);
    assert.ok(Math.abs(fills[0].alpha - THEME.boss.shadow.alpha) < 1e-9);
    const rim = colors.indexOf(THEME.boss.rim[type].color);
    assert.ok(rim > 0 && colors[rim - 1] === THEME.boss.outline && colors[rim + 1] === THEME.enemies[type].body, `${type}: contour → rim → body`);
    const crest = fills.find((f) => f.color === THEME.boss.crest.color && f.moves === THEME.boss.crest.spikes);
    assert.equal(!!crest, type === 'leviathan', `${type}: crest`);
  }
});

test('only bosses have a metal rim: no other enemy fills a rim colour', () => {
  const rims = new Set(Object.values(THEME.boss.rim).map((r) => r.color));
  for (const type of Object.keys(CONFIG.enemies)) {
    if (CONFIG.enemies[type].boss) continue;
    const { ctx, fills } = recCtx();
    drawEnemyShape(ctx, type, 50, 50, CONFIG.enemies[type].radius * CONFIG.world.tile);
    for (const f of fills) assert.ok(!rims.has(f.color) || f.color === THEME.enemies[type]?.plate || f.color === THEME.enemies[type]?.fin,
      `${type} fills the boss rim colour ${f.color}`);
  }
});

test('boss bar UI: a tap target with a damage trail; the card shrinks into the bar', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const bar = /\n\.boss \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(bar, /pointer-events:\s*auto/);
  assert.match(bar, /min-height:\s*44px/);
  assert.match(css, /\.boss-track \.trail \{[^}]*transition: width [^;]*\.6s/);
  assert.match(css, /\.boss-row\.down b \{[^}]*line-through/);
  assert.match(css, /\.bosscard\.to-bar \{[^}]*animation/);
  assert.ok(!/#ui > \.boss,/.test(css), 'the bar takes taps');
});

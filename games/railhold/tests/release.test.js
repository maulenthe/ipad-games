// Release check (docs/RELEASE_CHECK.md): every number on the screen is the number the simulation works with,
// a preview is what happens, saves survive, and the files are ready for the app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { TEXT, clock, num, pct } from '../src/text.js';
import { lineRows, siteRows, towerSheet } from '../src/show.js';
import { SAVE_VERSION, damageOf, newGame, price, priceNext, rangeOf, rateOf, sellPrice, station, stockMax, upPrice, yieldOf } from '../src/sim/state.js';
import { blocked, judge } from '../src/sim/ground.js';
import { applyAction as act } from '../src/sim/actions.js';
import { enemyAt, step, speedOf } from '../src/sim/step.js';
import { groupSize, planWave, startWave, toughness } from '../src/sim/waves.js';
import { deserialize, serialize } from '../src/sim/migrate.js';
import { createSaver } from '../src/engine/save.js';
import { createLoop } from '../src/engine/loop.js';
import { play } from './bots.js';

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), 'utf8');
const run = (s, sec, each) => { for (let i = 0; i < sec * CONFIG.tickRate; i++) { step(s); each?.(s); s._ev.length = 0; } return s; };
const H = CONFIG.hills;
const build = (s, at, ware = 'bolt') => { assert.ok(act(s, { type: 'build', ware, x: at.x, y: at.y }), `build at ${at.x}/${at.y}`); return s.towers.at(-1); };
/** A game that runs, with gold, and no attack on its way. */
function quiet(towersAt = [H[0]]) {
  const s = newGame(1); s.gold = 1e6;
  const ts = towersAt.map((h) => build(s, h));
  s.phase = 'play'; s.plan = planWave(s, 1, 'nw'); s.waveAt = 1e9; s.stats.scouts = true;
  return [s, ts.map((t) => t.id)];
}
const foe = (s, road, d, hp = 1e6, kind = 'runner') => { const e = { id: s.nextId++, road, kind, d, hp, max: hp, off: 0 }; s.enemies.push(e); return e; };

test('German numbers: 1.250 · 3,5 · −15 · +35 %, never NaN or −0', () => {
  assert.equal(num(1250), '1.250'); assert.equal(num(3.5, 1), '3,5'); assert.equal(num(-15), '−15'); assert.equal(num(1234567), '1.234.567');
  assert.equal(num(-0.2), '0'); assert.equal(num(NaN), '–'); assert.equal(num(Infinity), '–'); assert.equal(num(999.6), '1.000');
  assert.equal(pct(1.35), '+35 %'); assert.equal(pct(0.5), '−50 %'); assert.equal(clock(93), '1:33'); assert.equal(clock(0.2), '0:01'); assert.equal(clock(-3), '0:00');
});

test('Label above the finger: what a line promises per minute is what its trains bring (within 7 %)', () => {
  const cases = [
    ['one tower', [H[0]], (t) => ['d0', t[0]], 1, 0], ['tower and mill', [H[0]], (t) => ['d0', t[0], 'ymill'], 1, 0], ['mill', [], () => ['d0', 'ymill'], 1, 0],
    ['mill, two trains', [], () => ['d0', 'ymill'], 2, 0], ['mill and sawmill', [], () => ['d0', 'ymill', 'ysaw'], 1, 0], ['mine and mill, a wagon', [], () => ['d0', 'ymine', 'ymill'], 1, 1],
    ['two towers', [H[0], H[1]], (t) => ['d0', t[0], t[1]], 1, 0], ['two towers and sawmill, 2 trains, 3 wagons', [H[0], H[1]], (t) => ['d0', t[0], t[1], 'ysaw'], 2, 3],
    ['three towers and mine, 3 trains', [H[0], H[2], H[3]], (t) => ['d0', t[0], t[1], 'ymine', t[2]], 3, 0], ['four towers, 4 trains, 9 wagons', [H[0], H[1], H[2], H[3]], (t) => ['d0', ...t], 4, 9],
  ];
  for (const [name, at, stopsOf, trains, wagons] of cases) {
    const [s, ids] = quiet(at);
    assert.ok(act(s, { type: 'line', stops: stopsOf(ids) }), name);
    const l = s.lines[0];
    for (let i = 1; i < trains; i++) assert.ok(act(s, { type: 'drop', kind: 'train', target: l.id }));
    for (let i = 0; i < wagons; i++) assert.ok(act(s, { type: 'drop', kind: 'wagon', target: l.id }));
    let given = 0;
    const hungry = (q) => { for (const t of q.towers) t.stock = 0; for (const e of q._ev) if (e.k === 'give') given += e.b; };
    run(s, 60, hungry); given = 0; const from = s.stats.earned; run(s, 300, hungry);
    const say = yieldOf(s, l.stops, l._path.len, trains, wagons), rows = lineRows({ from: null, to: say, what: 'line', cost: 0, next: 0 }, 'bolt');
    const goods = ids.length ? given / 5 / ids.length : 0, gold = (s.stats.earned - from) / 5;
    for (const [label, shown, real] of [[TEXT.perTower('bolt'), say.goods, goods], [TEXT.gold, say.gold, gold]]) {
      assert.ok(Math.abs(real - shown) <= shown * 0.07 + 0.5, `${name}: ${label} promised ${shown.toFixed(1)}, real ${real.toFixed(1)}`);
      const row = rows.find((r) => r[1] === label);
      if (shown >= 0.5) assert.equal(row[2], `${num(Math.round(shown))}/min`); else assert.equal(row, undefined);
    }
  }
});

test('Label above the finger: before → after, worse in red, better in green, the price of a new line', () => {
  const [s, ids] = quiet();
  act(s, { type: 'line', stops: ['d0', ids[0]] });
  const l = s.lines[0], a = yieldOf(s, l.stops, l._path.len), stops = ['d0', ids[0], 'ymill'];
  act(s, { type: 'route', line: l.id, stops });
  const b = yieldOf(s, stops, l._path.len), rows = lineRows({ from: a, to: b, what: 'line', cost: 0, next: 0, halts: [1, 2] }, 'bolt');
  assert.deepEqual(rows[0].slice(1, 3), ['Halte', '1 → 2'], 'a stop joins: the label says so');
  assert.equal(rows[1][2], `${Math.round(a.goods)} → ${Math.round(b.goods)}/min`); assert.equal(rows[2][2], `0 → ${Math.round(b.gold)}/min`);
  assert.ok(b.goods < a.goods && b.gold > a.gold); assert.notEqual(rows[1][3], rows[2][3]); assert.equal(rows.length, 3, 'changing a line costs nothing: no price row');
  assert.equal(lineRows({ from: a, to: a, what: 'line', cost: 0, next: 0, halts: [1, 1] }, 'bolt')[0][3], '', 'no change, no colour');
  s.freeLines = 0; const cost = price(s, 'line'), next = priceNext(s, 'line'), g = s.gold;
  assert.deepEqual(lineRows({ from: null, to: a, what: 'line', cost, next }, 'bolt').at(-1).slice(1, 3), ['Neue Linie mit Zug', `−${cost} Gold, nächste: ${next}`]);
  assert.ok(act(s, { type: 'line', stops: ['d0', 'ysaw'] })); assert.equal(g - s.gold, cost, 'the price shown is the price paid'); assert.equal(price(s, 'line'), next, 'and the next one costs what the label said');
  assert.equal(s.lines.at(-1).trains.length, 1, 'a new line brings its train');
  assert.deepEqual(lineRows(null, 'bolt'), []);
});

test('Prices in the bar: what the slot shows is what the purchase takes; free things cost nothing', () => {
  const s = newGame(3); s.gold = 5000;
  for (const h of [H[0], H[1], H[2]]) { const p = price(s, 'bolt'), g = s.gold; build(s, h); assert.equal(g - s.gold, p); }
  assert.equal(price(s, 'bolt'), CONFIG.towers.bolt.price + 3 * CONFIG.towers.grow);
  assert.equal(price(s, 'line'), 0); act(s, { type: 'line', stops: ['d0', s.towers[0].id] }); assert.equal(s.gold, 5000 - 50 - 61 - 72);
  const l = s.lines[0].id;
  for (const kind of ['train', 'wagon', 'train', 'wagon']) { const p = price(s, kind), g = s.gold; assert.ok(p > 0); assert.ok(act(s, { type: 'drop', kind, target: l })); assert.equal(g - s.gold, p, kind); }
  s.tray.train = 1; assert.equal(price(s, 'train'), 0); const g = s.gold; assert.ok(act(s, { type: 'drop', kind: 'train', target: l })); assert.equal(s.gold, g);
  s.gold = price(s, 'wagon') - 0.5; assert.equal(act(s, { type: 'drop', kind: 'wagon', target: l }), false, 'half a gold short is short');
  assert.equal(TEXT.noGold(Math.ceil(price(s, 'wagon') - s.gold)), 'Es fehlen 1 Gold');
});

test('Tower sheet: the next level is what it says, the price is what it takes, selling pays what it shows', () => {
  for (const ware of ['bolt', 'shell']) {
    const s = newGame(1); s.gold = 1e5; s.depots.push({ id: 'd1', ware: 'shell', ...CONFIG.depots.d1 });
    const t = build(s, H[0], ware);
    for (let level = 1; level < CONFIG.towers.maxLevel; level++) {
      const say = towerSheet(s, t), g = s.gold;
      assert.equal(say.up, upPrice(t)); assert.equal(say.lack, 0);
      assert.ok(act(s, { type: 'up', tower: t.id })); assert.equal(g - s.gold, say.up);
      const now = towerSheet(s, t);
      say.vals.forEach((v, i) => assert.equal(now.vals[i].split(' → ')[0], `${v.split(' ')[0]} ${v.split(' → ')[1]}`, `${ware} level ${level + 1}`));
    }
    const end = towerSheet(s, t); assert.equal(end.up, 0); assert.ok(end.vals.every((v) => !v.includes('→')));
    assert.equal(end.vals[0], `${TEXT.damage} ${num(damageOf(t))}`); assert.equal(end.vals[1], `${TEXT.range} ${num(rangeOf(t))}`); assert.equal(end.vals[2], `${TEXT.stock} ${num(stockMax(t))}`);
    const g = s.gold; s.phase = 'play'; assert.equal(end.sell, sellPrice(t)); assert.ok(act(s, { type: 'sell', tower: t.id })); assert.equal(s.gold - g, end.sell);
  }
  const s = newGame(1), t = build(s, H[0]); s.gold = 30.4;
  assert.equal(towerSheet(s, t).lack, 50, 'gold that is missing, rounded up'); assert.equal(act(s, { type: 'up', tower: t.id }), false);
});

test('Tower sheet: damage, range and stock are the numbers the simulation fights with', () => {
  const [s, [id]] = quiet(), t = station(s, id); act(s, { type: 'up', tower: id });
  t.stock = stockMax(t); const e = foe(s, 'nw', 0, 1000), P = { x: 0, y: 0, a: 0 };
  const far = (d) => { enemyAt(e, d, P); return Math.hypot(P.x - t.x, P.y - t.y); };
  let d = 0; while (far(d) > rangeOf(t)) d++; // the first place on the road inside the range shown
  e.d = d - 8; e._x = undefined; const hp = e.hp; step(s); assert.ok(far(e.d) > rangeOf(t)); assert.equal(e.hp, hp, 'outside the range nobody shoots');
  e.d = d + 4; const stock = t.stock; step(s);
  assert.ok(Math.abs(hp - e.hp - damageOf(t)) < 1e-9, 'one hit takes the damage the sheet shows'); assert.equal(t.stock, stock - 1);
  const b = foe(s, 'nw', e.d, 1000, 'brute'); s.enemies.splice(s.enemies.indexOf(e), 1); t.cool = 0; step(s);
  assert.ok(Math.abs(1000 - b.hp - (damageOf(t) - CONFIG.enemies.brute.armor)) < 1e-9, 'armour takes what the lookup says');
});

test('Label of a tower in the hand: shots at an enemy that walks past, hill and road as the sim counts them', () => {
  const c = CONFIG.towers;
  for (const [name, x, y, hill, risk] of [['hill', H[0].x, H[0].y, true, false], ['flat', 1010, 430, false, false], ['at the road', 1010, 490, false, true]]) {
    const s = newGame(1); s.gold = 1e5;
    const j = judge(s, 'bolt', x, y); assert.ok(j.ok, name); assert.equal(j.hill, hill); assert.equal(j.risk, risk);
    const t = build(s, j); s.phase = 'play'; s.plan = planWave(s, 1, 'nw'); s.waveAt = 1e9; s.stats.scouts = true;
    assert.equal(rangeOf(t), c.bolt.range * (hill ? c.hill : 1)); assert.equal(rateOf(t), c.bolt.rate * (risk ? c.near : 1));
    assert.ok(TEXT.onHill.includes(`${Math.round((c.hill - 1) * 100)} % mehr Reichweite`)); assert.ok(TEXT.atRoad.includes(`${Math.round((c.near - 1) * 100)} % schneller`));
    const rows = siteRows(j, 'bolt', price(s, 'bolt'), priceNext(s, 'bolt')).map((r) => r[1]);
    assert.equal(rows.includes(TEXT.onHill), hill); assert.equal(rows.includes(TEXT.atRoad), risk); assert.ok(rows.includes(TEXT.joinsNot));
    foe(s, Object.keys(j.cover)[0], 0); let shots = 0;
    run(s, 40, (q) => { t.stock = stockMax(t); t.hp = 1e6; for (const e of q._ev) if (e.k === 'bolt') shots++; });
    assert.ok(Math.abs(shots - j.hits) <= Math.max(2, j.hits * 0.1), `${name}: the label says ${j.hits} shots, the tower fired ${shots}`);
    assert.equal(TEXT.shots(j.hits), `Schießt ${j.hits}-mal auf jeden Läufer`);
  }
});

test('Head and map: life at the gate, clock, number at the arrow, pay of the town', () => {
  const [s] = quiet([]);
  foe(s, 'se', 1e4, 5); run(s, 0.1); assert.equal(s.gate, CONFIG.gate.hp - CONFIG.enemies.runner.hurt);
  foe(s, 'se', 1e4, 5, 'brute'); run(s, 0.1); assert.equal(s.gate, CONFIG.gate.hp - CONFIG.enemies.runner.hurt - CONFIG.enemies.brute.hurt);
  s.waveAt = s.t + 12.3; assert.equal(TEXT.inTime(s.waveAt - s.t), 'in 0:13'); assert.equal(TEXT.attack(s.wave + 1), `Angriff 1 von ${CONFIG.waves.count}`);
  for (const n of [1, 4, 9, 14, 20]) { // the arrow shows how many come over each road
    const q = newGame(n); q.t = 100; q.plan = planWave(q, n); startWave(q);
    for (const g of q.plan.groups) assert.equal(q.spawns.filter((p) => p.road === g.road).length, groupSize(g), `attack ${n}`);
  }
  const g = play('warten', 3, 1, CONFIG.waves.first + CONFIG.waves.every + 2); // second attack: the town pays
  assert.equal(g.wave, 2); assert.ok(TEXT.cards[2].text.includes(`je ${CONFIG.waves.pay} Gold`));
  const a = play('warten', 3, 1, CONFIG.waves.first + CONFIG.waves.every - 0.5), kills = (g.stats.kills - a.stats.kills) * CONFIG.enemies.runner.gold;
  assert.equal(Math.round(g.gold - a.gold - kills), CONFIG.waves.pay);
});

test('End sheet: attacks held, enemies beaten and gold fetched are those of this game; reason and advice fit', () => {
  const s = play('gut', 7, 5, 420); let dead = 0, home = 0;
  run(s, 60, (q) => { for (const e of q._ev) { if (e.k === 'dead') dead++; if (e.k === 'gold' && e.x !== CONFIG.gate.x) home += e.a; } });
  const a = play('gut', 7, 5, 420);
  assert.equal(s.stats.kills - a.stats.kills, dead); assert.ok(Math.abs(s.stats.earned - a.stats.earned - home) < 1e-6);
  s.gate = 1; foe(s, 'ne', 1e4, 5); run(s, 0.1);
  assert.equal(s.phase, 'lost'); assert.equal(s.stats.why.road, Object.entries(s.stats.leak).sort((x, y) => y[1] - x[1])[0][0]);
  const [held, beaten, gold] = TEXT.stats(s);
  assert.equal(held[0], `${s.wave - 1} von ${CONFIG.waves.count}`); assert.equal(beaten[0], num(s.stats.kills)); assert.equal(gold[0], num(Math.round(s.stats.earned)));
  for (const why of [{ road: 'nw', towers: 0, silent: 0, down: 0 }, { road: 'ne', towers: 3, silent: 0, down: 2 }, { road: 'se', towers: 2, silent: 1, down: 0 }, { road: 'sw', towers: 2, silent: 0, down: 0 }]) {
    assert.ok(TEXT.lostWhy(why).length > 30 && !/undefined|NaN/.test(TEXT.lostWhy(why))); assert.ok(TEXT.advice(why).startsWith('Rat: '));
  }
  assert.equal(new Set([0, 1, 2, 3].map((i) => TEXT.advice([{ towers: 0 }, { towers: 3, down: 2 }, { towers: 2, silent: 1 }, { towers: 2 }][i]))).size, 4, 'four reasons, four pieces of advice');
  const w = play('gut', 7919 * 3, 5); if (w.phase === 'won') assert.equal(TEXT.stats(w)[0][0], `${CONFIG.waves.count} von ${CONFIG.waves.count}`);
});

test('Special choice: each card says what the valley really gets', () => {
  const take = (kind) => { const [s] = quiet(); s.offer = [kind, 'x']; s.phase = 'reward'; assert.ok(act(s, { type: 'reward', pick: 0 })); return s; };
  const m = take('marsh'), e = foe(m, CONFIG.marsh.road, 0);
  let slow = 0; for (let d = 0; d < 700 && !slow; d += 4) { e.d = d; e._x = undefined; step(m); if (speedOf(m, e) < CONFIG.enemies.runner.speed) slow = speedOf(m, e); }
  assert.equal(slow, CONFIG.enemies.runner.speed * CONFIG.marsh.slow); assert.ok(TEXT.special.marsh[1].includes(`${num(CONFIG.marsh.slow * 100)} %`));
  const d = take('depot'); assert.equal(d.freeLines, CONFIG.line.start + CONFIG.depot2.lines); assert.equal(d.tray.train, CONFIG.depot2.trains);
  assert.ok(TEXT.special.depot[1].includes(`${CONFIG.depot2.lines} Linie`) && TEXT.special.depot[1].includes(`${CONFIG.depot2.trains} Zügen`));
  const c = take('clear'), j = judge(c, 'bolt', H[4].x, H[4].y); assert.ok(j.ok && j.hill); assert.equal(j.range, CONFIG.towers.bolt.range * CONFIG.towers.hill);
  const g = take('gold'); assert.ok(station(g, 'ygold')); assert.ok(TEXT.special.gold[1].includes(num(CONFIG.yards.gold.value / CONFIG.yards.mill.value, 1)));
});

test('"So spielst du": five cards, the lookup names every thing, place and enemy with the numbers of config.js', () => {
  assert.equal(TEXT.cards.length, 5); assert.deepEqual(TEXT.cards.map((c) => c.id), ['goal', 'touch', 'gold', 'danger', 'tips']); assert.equal(TEXT.cards[4].list.length, 3);
  const all = Object.values(TEXT.look).flat(), kinds = all.map((e) => e[0]);
  for (const k of [...Object.keys(CONFIG.wares), 'line', 'train', 'wagon', 'up', 'gate', 'ymill', 'ysaw', 'ymine', 'hill', ...Object.keys(CONFIG.enemies), 'arrow', 'life', 'sack', 'fire']) assert.ok(kinds.includes(k), `lookup lacks ${k}`);
  for (const [kind, name, line] of all) { assert.ok(name && line.length > 15 && line.length < 260, kind); assert.ok(!/undefined|NaN|Infinity/.test(line), line); }
  const of = (k) => all.find((e) => e[0] === k)[2], T = CONFIG.towers, E = CONFIG.enemies;
  assert.ok(of('bolt').includes(`Schaden ${T.bolt.damage}`) && of('bolt').includes(`Kostet ${T.bolt.price} Gold und ${T.grow} mehr`) && of('shell').includes(`Vorrat ${T.shell.stock}`) && of('shell').includes(`Kostet ${T.shell.price} Gold und ${T.grow} mehr`));
  for (const k in E) assert.ok(of(k).includes(`Tempo ${E[k].speed}`) && of(k).includes(`${E[k].gold} Gold`) && of(k).includes(`${E[k].hurt} Leben`), k);
  assert.ok(of('runner').includes(`Leben ${E.runner.hp} im ersten Angriff, im letzten ${Math.round(E.runner.hp * toughness(CONFIG.waves.count))}`), of('runner'));
  assert.ok(of('brute').includes(`${E.brute.hp / E.runner.hp}-mal so viel Leben`) && of('swarm').includes(`${E.swarm.hp / E.runner.hp * 100} %`));
  assert.ok(!/verdoppelt/.test(of('train')), 'a second train does not always double what comes');
  assert.ok(of('brute').includes('Ab Angriff 4') && of('swarm').includes('ab Angriff 10'));
  for (let n = 1; n <= CONFIG.waves.count; n++) { const p = planWave(newGame(n), n); assert.equal(p.groups.some((g) => g.brute > 0), n >= 4, `brutes in attack ${n}`); assert.equal(p.groups.some((g) => g.swarm > 0), n >= 10, `swarm in attack ${n}`); assert.equal(p.groups.length > 1, n >= 7, `roads in attack ${n}`); }
  // A yard fills what the lookup says per minute.
  for (const [kind, id] of [['mill', 'ymill'], ['saw', 'ysaw'], ['mine', 'ymine']]) {
    const [s] = quiet([]), y = station(s, id); let sacks = 0; y.stock = 5;
    run(s, 60, () => { if (y.stock > 5) { sacks += y.stock - 5; y.stock = 5; } });
    const perMin = Math.round(60 / CONFIG.yards[kind].every * CONFIG.yards[kind].value);
    assert.ok(Math.abs(sacks * CONFIG.yards[kind].value - perMin) <= CONFIG.yards[kind].value * 1.01, `${kind}: ${sacks} sacks`); assert.ok(of(id).includes(`${perMin} Gold je Minute`), of(id));
  }
  assert.ok(TEXT.cards[0].text.includes(`${Math.round((CONFIG.waves.first + CONFIG.waves.every * CONFIG.waves.count) / 60)} Minuten`));
});

test('All words live in text.js; no word about browsers, tabs or home screens', () => {
  const words = /(['"`])[A-ZÄÖÜ][a-zäöüß]+(?: [^'"`\n]*)?\1/g, fine = /Avenir|Segoe|DejaVu|Bitstream|Charter|Georgia/; // a quoted text that begins like a word
  for (const dir of ['../src/', '../src/sim/', '../src/engine/']) for (const f of readdirSync(here(dir)).filter((n) => n.endsWith('.js') && n !== 'text.js' && n !== 'check.js')) {
    const code = read(dir + f).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of code.match(words) ?? []) assert.ok(fine.test(m), `${f}: ${m.slice(0, 60)}`);
    assert.ok(!/[äöüßÄÖÜ]/.test(code), `${f} holds German letters outside text.js`);
  }
  const all = read('../src/text.js') + read('../index.html').replace(/<meta[^>]*>|<link[^>]*>/g, '');
  assert.ok(!/Safari|Browser|Homescreen|Home-Bildschirm|Startbildschirm|neu laden|Webseite|Lesezeichen|Tab-Leiste/i.test(all.replace(/\/\/.*$/gm, '')));
  for (const [id, line] of Object.entries(TEXT.guide)) { assert.ok(line.split(/\s+/).length <= 14, `${id}: ${line}`); assert.ok(!/[.!?] /.test(line), `one sentence per step: ${line}`); }
  for (const line of Object.values(TEXT.tips)) assert.ok(line.split(/[.!?] /).length <= 2 && line.split(/\s+/).length <= 16, line);
});

test('Type from 13 px, canvas labels from 15 px, contrast from 4.5 : 1', () => {
  const css = read('../style.css');
  for (const m of css.matchAll(/font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/g)) assert.ok(Number(m[1]) >= 13, m[0]);
  for (const m of read('../src/render.js').matchAll(/`\d+ (\d+)px \$\{FONT\}`/g)) assert.ok(Number(m[1]) >= 15, m[0]);
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const v = Object.fromEntries([...css.matchAll(/--(\w+): (#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
  for (const [fg, bg] of [[v.ink, v.paper], [v.soft, v.paper], [v.paper, v.ink], [v.red, v.paper], [v.green, v.paper], ['#D6D0C0', v.ink], ['#5A5B5E', '#F6F1E4'], ['#2F6B3A', '#F6F1E4'], ['#B3261E', '#F6F1E4']]) assert.ok(ratio(fg, bg) >= 4.5, `${fg} on ${bg}: ${ratio(fg, bg).toFixed(2)}`);
});

test('Safe areas, upright hint, no zoom, no selection, reduced motion, icon without transparency', () => {
  const css = read('../style.css'), html = read('../index.html');
  for (const side of ['top', 'right', 'bottom', 'left']) assert.ok(css.includes(`env(safe-area-inset-${side}`), side);
  assert.match(css, /#ui \{[^}]*top: var\(--sa-t\); right: var\(--sa-r\); bottom: var\(--sa-b\); left: var\(--sa-l\)/);
  assert.match(css, /@media \(orientation: portrait\)/); assert.ok(html.includes('id="rotate"') && TEXT.rotate.length > 10);
  assert.match(html, /user-scalable=no/); assert.match(html, /viewport-fit=cover/); assert.match(css, /user-select: none/); assert.match(css, /touch-action: none/); assert.match(css, /overscroll-behavior: none/);
  assert.match(css, /prefers-reduced-motion: reduce/); assert.match(read('../src/render.js'), /prefers-reduced-motion: reduce/);
  assert.ok(!/https?:\/\//.test(html + css), 'no foreign address');
  const png = readFileSync(here('../icon-1024.png'));
  assert.equal(png.readUInt32BE(16), 1024); assert.equal(png.readUInt32BE(20), 1024); assert.equal(png[25], 2, 'colour type 2 = RGB without an alpha channel');
  assert.match(read('../manifest.webmanifest'), /icon-1024\.png/);
});

test('Saves: the save of v0.2 loads and plays on; a broken save falls back to the backup, then to a new game', () => {
  const old = read('./fixtures/save-v0.2.json'), s = deserialize(old), raw = JSON.parse(old);
  assert.equal(raw.saveVersion, 2); assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, raw.wave); assert.ok(s.gold >= raw.gold); assert.equal(s.towers.length, raw.towers.length); assert.equal(s.guide, false); assert.equal(s.easy, false);
  assert.ok(s.towers.every((t) => typeof t.near === 'boolean'));
  run(s, 120); assert.ok(s.t > raw.t + 100 && Number.isFinite(s.gold) && s.gold >= 0);
  // The save of v0.3 held a mill on two lines: it stays on the first, the game goes on.
  const v3 = JSON.parse(read('./fixtures/save-v0.3.json')), q = deserialize(read('./fixtures/save-v0.3.json'));
  assert.equal(v3.saveVersion, 3); assert.equal(v3.lines.filter((l) => l.stops.includes('ymill')).length, 2);
  assert.equal(q.lines.filter((l) => l.stops.includes('ymill')).length, 1); assert.equal(q.lines.length, v3.lines.length); assert.equal(q.wave, v3.wave); assert.deepEqual(q.stats.round, { foes: 0, trains: 0 });
  run(q, 120); assert.ok(q.t > v3.t + 100 && q.gold >= 0);
  for (const bad of ['', 'x', 'null', '[]', '{"saveVersion":3}', old.replace('"gold":', '"gold":null,"x":'), old.replace(/"ware":"bolt"/, '"ware":"laser"'), old.replace(/"stops":\["d0"/, '"stops":["d7"'), old.replace('"phase":"play"', '"phase":"party"'), old.replace(/"road":"(nw|ne|se|sw)"/, '"road":"up"')]) assert.throws(() => deserialize(bad), `must be refused: ${bad.slice(0, 40)}`);
  // The store of the device, as the saver sees it.
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const saver = createSaver('test'), a = play('gut', 3, 5, 200), b = play('gut', 3, 5, 230);
  saver.save(a); saver.save(b);
  assert.equal(saver.load().t, b.t);
  store.set('test:save', '{"saveVersion":3,"phase":"play","towers":"x"}');
  assert.equal(saver.load().t, a.t, 'the backup is taken'); assert.ok(saver.broken); assert.equal(store.has('test:save'), false, 'the broken save is gone');
  store.set('test:save', 'kaputt'); store.set('test:save-backup', '{}');
  const fresh = createSaver('test'); assert.equal(fresh.load(), null); assert.ok(fresh.broken); assert.equal(store.size, 0, 'both are gone: the next start is a new game, no loop');
  // The game breaks twice in a row: the saved game is dropped.
  saver.save(a); assert.equal(saver.crashed(), false); assert.ok(store.has('test:save')); assert.equal(saver.crashed(), true); assert.equal(store.has('test:save'), false);
  saver.save(a); assert.equal(saver.crashed(), false); saver.healthy(); assert.equal(saver.crashed(), false, 'a game that ran in between starts the count again');
  // The memory of the player survives nonsense.
  store.set('test:meta', '{"guided":true,"tips":{"raid":true}}'); assert.deepEqual(saver.meta(), { guided: true, tips: { raid: true }, speed: 1 });
  saver.keep({ guided: true, tips: {}, speed: 2 }); assert.equal(saver.meta().speed, 2, 'the pace of the player outlives a reload'); store.set('test:meta', 'x'); assert.deepEqual(saver.meta(), { guided: false, tips: {}, speed: 1 });
  globalThis.localStorage = { getItem() { throw new Error('private'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('private'); } };
  const shut = createSaver('test'); shut.save(a); assert.equal(shut.load(), null); assert.equal(shut.crashed(), false); assert.deepEqual(shut.meta(), { guided: false, tips: {}, speed: 1 });
  delete globalThis.localStorage;
});

test('Closing at any moment: the saved game goes on exactly as the running one', () => {
  for (const at of [3, 44, 131, 305, 431, 700]) {
    const a = play('gut', 11, 5, at), b = deserialize(serialize(a));
    run(a, 45); run(b, 45); assert.equal(serialize(a), serialize(b), `closed at ${at} s`);
  }
  let s = play('gut', 7919, 5, 240); for (let i = 0; i < 4000 && s.phase !== 'reward'; i++) step(s);
  if (s.phase === 'reward') { const b = deserialize(serialize(s)); assert.equal(b.phase, 'reward'); assert.ok(act(b, { type: 'reward', pick: 0 })); }
  const intro = newGame(5, true); build(intro, H[0]); const back = deserialize(serialize(intro)); assert.equal(back.phase, 'intro'); assert.equal(back.guide, true); assert.equal(back.towers.length, 1);
});

test('Same seed, same moves: the same game', () => {
  assert.equal(serialize(play('gut', 99, 5, 500)), serialize(play('gut', 99, 5, 500)));
  assert.notEqual(serialize(play('gut', 99, 5, 500)), serialize(play('gut', 100, 5, 500)));
});

test('Coming back from the background: no jump in time', () => {
  let frame = null, steps = 0, now = 0, speed = 1;
  const raf = globalThis.requestAnimationFrame, caf = globalThis.cancelAnimationFrame, perf = performance.now;
  globalThis.requestAnimationFrame = (f) => { frame = f; return 1; }; globalThis.cancelAnimationFrame = () => {}; performance.now = () => now;
  try {
    const loop = createLoop({ tickRate: CONFIG.tickRate, update: () => { steps++; }, render: () => {}, getSpeed: () => speed });
    loop.start(); now = 100; frame(now); assert.equal(steps, 3, 'a tenth of a second is three steps');
    steps = 0; now += 10 * 60 * 1000; frame(now); assert.ok(steps <= 8, `ten minutes away made ${steps} steps (a quarter of a second at most)`);
    steps = 0; speed = 0; now += 5000; frame(now); now += 16; frame(now); assert.equal(steps, 0, 'a stopped game makes no step');
    loop.stop();
  } finally { globalThis.requestAnimationFrame = raf; globalThis.cancelAnimationFrame = caf; performance.now = perf; }
});

test('Fuzz: three times 2,000 random moves in a guided game, no crash, no value out of range, always saveable', () => {
  for (const seed of [11, 12, 13]) {
    const s = newGame(seed, seed === 11); let r = seed * 7919;
    const rnd = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; }, any = (l) => l[Math.floor(rnd() * l.length)];
    for (let i = 0; i < 2000; i++) {
      const ids = ['d0', 'd1', 'd2', 'd9', 'ymill', 'ysaw', 'ymine', 'ygold', ...s.towers.map((t) => t.id), 't99', '__proto__'], stops = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => any(ids));
      if (rnd() < 0.7) stops[0] = any(['d0', 'd0', 'd1', 'd2']);
      const line = any([...s.lines.map((l) => l.id), 999, 'x']), tower = any(ids);
      act(s, any([{ type: 'line', stops }, { type: 'route', line, stops }, { type: 'remove', line }, { type: 'drop', kind: any(['train', 'wagon', 'up', 'x']), target: any([line, tower]) }, { type: 'reward', pick: any([0, 1, 7, 'a']) },
        { type: 'build', ware: any(['bolt', 'bolt', 'shell', 'constructor']), x: rnd() * 1300 - 60, y: rnd() * 760 - 50 }, { type: 'build', ware: 'bolt', x: any(H).x, y: any(H).y }, { type: 'up', tower }, { type: 'sell', tower: rnd() < 0.3 ? tower : 'x' },
        { type: 'guide', on: any([false, true, 1]) }, { type: 'toString' }, { type: 'constructor' }, null, {}, 7]));
      run(s, 0.4); if (s.phase === 'lost' || s.phase === 'won') { s.phase = 'play'; s.gate = 20; s.wave = Math.min(s.wave, 18); s.plan ??= planWave(s, s.wave + 1); } if (rnd() < 0.15) s.gold += 150;
      if (i % 250 === 0) { const b = deserialize(serialize(s)); assert.equal(serialize(b), serialize(s)); }
    }
    const text = serialize(s); assert.ok(!/NaN|Infinity|undefined|null,"stock/.test(text));
    assert.ok(s.gold >= 0 && s.gate >= 0 && s.freeLines >= 0 && Object.values(s.tray).every((n) => n >= 0) && s.towers.every((t) => t.stock >= 0 && t.stock <= stockMax(t) && t.level <= CONFIG.towers.maxLevel));
    assert.ok(s.lines.length <= CONFIG.line.max && s.lines.every((l) => l.trains.length <= CONFIG.train.maxTrains && l.trains.every((t) => t.cargo >= 0 && t.sacks >= 0 && t.wagons <= CONFIG.train.maxWagons && Number.isFinite(t.pos)) && l.stops.every((id) => station(s, id))));
    assert.ok(s.enemies.length <= CONFIG.maxEnemies);
  }
});

test('A yard hangs on one line only: what all labels promise together is what comes home (within 7 %)', () => {
  const [s, ids] = quiet([H[0], H[1]]);
  assert.ok(act(s, { type: 'line', stops: ['d0', ids[0], 'ymill'] })); assert.ok(act(s, { type: 'line', stops: ['d0', 'ymine'] })); s.freeLines = 2;
  assert.equal(act(s, { type: 'line', stops: ['d0', 'ymine'] }), false, 'a second line to the same mine is refused');
  assert.equal(act(s, { type: 'route', line: s.lines[0].id, stops: ['d0', ids[0], 'ymill', 'ymine'] }), false);
  assert.ok(act(s, { type: 'route', line: s.lines[1].id, stops: ['d0', 'ymine', 'ysaw'] }), 'its own line may go on from it');
  assert.ok(act(s, { type: 'line', stops: ['d0', ids[1]] })); act(s, { type: 'drop', kind: 'train', target: s.lines[1].id }); act(s, { type: 'drop', kind: 'wagon', target: s.lines[1].id });
  const said = s.lines.reduce((a, l) => a + yieldOf(s, l.stops, l._path.len, l.trains.length, l.trains.reduce((n, t) => n + t.wagons, 0)).gold, 0);
  run(s, 60); const from = s.stats.earned; run(s, 300);
  const real = (s.stats.earned - from) / 5;
  assert.ok(Math.abs(real - said) <= said * 0.07, `all labels together promise ${said.toFixed(1)} gold a minute, the trains bring ${real.toFixed(1)}`);
});

test('Every purchase shows the price after it: tower, line, train and wagon cost next what the label said', () => {
  const s = newGame(2); s.gold = 1e5;
  for (const h of [H[0], H[1]]) { const next = priceNext(s, 'bolt'); build(s, h); assert.equal(price(s, 'bolt'), next); assert.equal(price(s, 'shell') - CONFIG.towers.shell.price, next - CONFIG.towers.bolt.price, 'every tower makes both kinds dearer'); }
  s.phase = 'play'; s.plan = planWave(s, 1, 'nw'); s.waveAt = 1e9;
  for (const stops of [['d0', s.towers[0].id], ['d0', s.towers[1].id], ['d0', 'ymill'], ['d0', 'ysaw']]) { const next = priceNext(s, 'line'); assert.ok(act(s, { type: 'line', stops })); assert.equal(price(s, 'line'), next, `line ${stops}`); }
  s.tray.train = 2;
  for (const kind of ['train', 'train', 'train', 'wagon', 'wagon']) { const next = priceNext(s, kind); assert.ok(act(s, { type: 'drop', kind, target: s.lines[kind === 'train' ? 0 : 1].id })); assert.equal(price(s, kind), next, kind); }
  assert.equal(TEXT.cost(61, 72), '−61 Gold, nächster: 72'); assert.equal(TEXT.cost(0, 110, 'line'), 'frei, nächste: 110 Gold'); assert.equal(TEXT.cost(0, 0), 'frei');
});

test('A tower at a track hangs on that line at once, and the label says so before; a place kept free says why', () => {
  const [s, ids] = quiet(); act(s, { type: 'line', stops: ['d0', ids[0]] });
  const p = s.lines[0]._path; let on = null, off = null;
  for (let i = 4; i < p.xs.length - 4 && !on; i++) { const j = judge(s, 'bolt', p.xs[i] + CONFIG.site.join - 4, p.ys[i]); if (j.ok && j.join) on = j; }
  off = judge(s, 'bolt', on.x + (on.x < 430 ? -1 : 1) * 70, on.y); if (!off.ok) off = judge(s, 'bolt', H[1].x, H[1].y);
  assert.ok(on && off); assert.equal(on.join, s.lines[0].id);
  assert.ok(off.ok && !off.join, 'further away it is no stop');
  assert.ok(siteRows(on, 'bolt', 1, 2).some((r) => r[1] === TEXT.joins)); assert.ok(siteRows(off, 'bolt', 1, 2).some((r) => r[1] === TEXT.joinsNot));
  const lone = build(newGame(1), H[1]); assert.ok(lone);
  build(s, on); assert.ok(s.lines[0].stops.includes(s.towers.at(-1).id), 'at the track: it is a stop now');
  const fresh = newGame(1);
  for (const [x, y] of [[CONFIG.depots.d1.x, CONFIG.depots.d1.y + 20], [CONFIG.depots.d2.x, CONFIG.depots.d2.y], [CONFIG.yards.gold.x + 10, CONFIG.yards.gold.y]]) { assert.equal(blocked(fresh, x, y), 'later'); assert.ok(siteRows(judge(fresh, 'bolt', x, y), 'bolt', 1, 2)[0][1].includes('später')); }
  assert.equal(blocked(fresh, CONFIG.depots.d0.x, CONFIG.depots.d0.y + 20), 'full');
});

test('After a breakthrough the game knows where and why; after an attack it knows where the gold came from', () => {
  const [s, ids] = quiet(); act(s, { type: 'line', stops: ['d0', ids[0]] });
  foe(s, 'se', 1e4, 5); run(s, 0.1);
  assert.deepEqual([s.stats.breach.road, s.stats.breach.towers], ['se', 0]); assert.equal(TEXT.breach(s.stats.breach), 'Durchbruch im Südosten: Dort steht kein Turm.');
  const id = s.stats.breach.id; foe(s, 'se', 1e4, 5); run(s, 0.1); assert.equal(s.stats.breach.id, id, 'once per road and attack');
  station(s, ids[0]).stock = 0; s.lines.length = 0; foe(s, 'nw', 1e4, 5); run(s, 0.1);
  assert.deepEqual([s.stats.breach.road, s.stats.breach.towers, s.stats.breach.silent], ['nw', 1, 1]); assert.ok(TEXT.breach(s.stats.breach).includes('leer'));
  assert.ok(TEXT.breach({ road: 'nw', towers: 1, silent: 0, down: 1 }).includes('brennen')); assert.ok(TEXT.breach({ road: 'nw', towers: 2, silent: 0, down: 0 }).includes('Bau sie aus'));
  // Gold of an attack: the town, the enemies, the trains. Together they are what the purse gained.
  const g = play('warten', 3, 1, CONFIG.waves.first + CONFIG.waves.every - 0.5), gold = g.gold; run(g, 1);
  const r = g.stats.last; assert.equal(r.n, 1); assert.equal(r.town, CONFIG.waves.pay);
  assert.ok(Math.abs(g.gold - gold - r.town) < 0.01, 'the town pays when the next attack starts');
  const scouts = CONFIG.waves.scouts * CONFIG.enemies.runner.gold; // they came before the first attack
  assert.ok(Math.abs(r.foes + r.trains + scouts + CONFIG.start.gold - CONFIG.towers.bolt.price + r.town - g.gold) < 0.01, `enemies ${r.foes}, trains ${r.trains}`);
  assert.equal(TEXT.round(r), `Angriff 1 vorbei: 60 Gold von der Stadt, ${r.foes} für Feinde, ${Math.round(r.trains)} mit Zügen.`);
});

test('The head shows the life of a runner in the next attack; enemies grow tougher step by step, with no jump', () => {
  for (const [n, easy] of [[1, false], [5, true], [9, true], [12, false], [20, false]]) {
    const s = newGame(4, easy); s.t = 10; s.plan = planWave(s, n); const shown = Math.round(CONFIG.enemies.runner.hp * s.plan.hp);
    startWave(s); s.phase = 'play'; s.waveAt = 1e9; s.stats.scouts = true; while (!s.enemies.some((e) => e.kind === 'runner')) step(s);
    assert.equal(Math.round(s.enemies.find((e) => e.kind === 'runner').max), shown, `attack ${n}`);
  }
  const more = (n) => toughness(n) / toughness(n - 1);
  for (let n = 2; n <= CONFIG.waves.count; n++) assert.ok(more(n) < 1.18, `attack ${n} is ${((more(n) - 1) * 100).toFixed(0)} % tougher than the one before`);
  for (let n = 15; n <= CONFIG.waves.count; n++) assert.ok(more(n) < more(10), 'the late attacks grow more gently than the middle ones');
});

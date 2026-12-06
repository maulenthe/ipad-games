// Säule 6: results of other players are compared on this device (no server). Codes come from a pasted message or a link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeResult, findCodes, cleanName, orderFit, addRival, dailyBoard, compareDaily, dailyTarget } from '../src/sim/daily.js';
import { shareText, linkCode } from '../src/daily-ui.js';
import { CONFIG } from '../src/config.js';

const order = { date: '2026-12-06', mapId: 'eisenkessel' };
const res = (points, extra = {}) => ({ date: '2026-12-06', mapId: 'eisenkessel', wave: 20, lives: 10, points, stars: 2, ...extra });

test('a pasted message or link yields its code; broken and doubled codes are left out', () => {
  const a = encodeResult(res(1800));
  const b = encodeResult(res(900, { wave: 12, lives: 0, stars: 0 }));
  const text = `Tagesbefehl 2026-12-06 · Eisenkessel · Welle 20\n●●◐●\n${a}\nhttps://x.example/games/supply-line/#tb=${b}\n${a}`;
  assert.deepEqual(findCodes(text).map((r) => r.points), [1800, 900]);
  const broken = a.slice(0, -1) + (a.at(-1) === '0' ? '1' : '0');
  assert.deepEqual(findCodes(`code: ${broken}`), []);
  assert.deepEqual(findCodes(a.replace('.1800.', '.9800.')), [], 'changed points break the checksum');
  assert.deepEqual(findCodes(null), []);
});

test('names are cleaned and short', () => {
  assert.equal(cleanName('  Anna\n  B. '), 'Anna B.');
  assert.equal(cleanName('x'.repeat(40)).length, CONFIG.daily.nameMax);
  assert.equal(cleanName(undefined), '');
});

test('a result fits the order only with the same date and map', () => {
  assert.equal(orderFit(order, res(1)), 'ok');
  assert.equal(orderFit(order, res(1, { date: '2026-12-05' })), 'day');
  assert.equal(orderFit(order, res(1, { mapId: 'kohlental' })), 'map');
});

test('the board keeps only this order, replaces a name or the same result, and drops the weakest above the limit', () => {
  let b = addRival([{ ...res(500, { date: '2026-12-05' }), name: 'Alt' }], order, res(1200), 'Anna');
  assert.deepEqual(b.map((r) => r.name), ['Anna'], 'yesterday drops out');
  b = addRival(b, order, res(1500), 'anna');
  assert.deepEqual(b.map((r) => [r.name, r.points]), [['anna', 1500]], 'same name (any case) replaces');
  b = addRival(b, order, res(1500), 'Ben');
  assert.equal(b.length, 1, 'the same result twice is one line');
  assert.deepEqual(addRival(b, order, res(99, { mapId: 'kohlental' }), 'C'), b, 'another map is not added');
  for (let i = 0; i < CONFIG.daily.rivalsMax + 2; i++) b = addRival(b, order, res(100 + i), `P${i}`);
  assert.equal(b.length, CONFIG.daily.rivalsMax);
  assert.equal(b.at(-1).points, 100 + 3, '1 + 10 lines: the three weakest dropped');
});

test('the board ranks points, then lives, then wave; a full tie shares the rank', () => {
  const rivals = [{ ...res(1500), name: 'A' }, { ...res(1500, { lives: 12 }), name: 'B' }, { ...res(900), name: 'C' }];
  const board = dailyBoard(order, res(1500), rivals);
  assert.deepEqual(board.rows.map((r) => [r.name || 'me', r.rank]), [['B', 1], ['me', 2], ['A', 2], ['C', 4]]);
  assert.equal(board.me.rank, 2);
  assert.equal(board.rivals, 3);
  assert.equal(dailyTarget(board).name, 'B');
  assert.equal(dailyTarget(dailyBoard(order, res(2000), rivals)), null, 'first place: no target');
  assert.equal(dailyTarget(dailyBoard(order, null, rivals)).name, 'B', 'no own result: the leader is the target');
  assert.equal(dailyBoard(order, res(1, { date: '2026-12-05' }), []).me, null, 'yesterday is not on today’s board');
});

test('the comparison names the lead and the better value per row', () => {
  const c = compareDaily(order, res(1500, { wave: 20, lives: 8 }), res(1300, { lives: 12 }));
  assert.equal(c.fit, 'ok');
  assert.equal(c.lead, 200);
  assert.deepEqual(c.rows.map((r) => r.better), ['me', null, 'them', null]);
  const none = compareDaily(order, null, res(1300));
  assert.equal(none.lead, null);
  assert.ok(none.rows.every((r) => r.me === null && r.better === null));
  assert.equal(compareDaily(order, res(1), res(1, { date: '2026-12-01' })).fit, 'day');
});

test('the shared text carries the code and a link that opens the check', () => {
  const r = { ...res(1800), series: '●●◐' };
  const code = encodeResult(r);
  const text = shareText(r, code, 'https://maulenthe.github.io/ipad-games/games/supply-line/');
  assert.ok(text.includes('●●◐'));
  assert.ok(text.endsWith(`/games/supply-line/#${CONFIG.daily.hashKey}=${code}`));
  assert.deepEqual(findCodes(text).map((x) => x.points), [1800], 'code and link count once');
  assert.equal(linkCode(`#${CONFIG.daily.hashKey}=${code}`), code);
  assert.equal(linkCode('#other=1'), null);
  assert.equal(linkCode(''), null);
});

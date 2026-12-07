// Säule 6: results of other players are compared on this device (no server). Codes come from a pasted message or a link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeResult, findCodes, cleanName, orderFit, addRival, dailyBoard, compareDaily, dailyTarget, dailyOrder, dailyPlausible, dailyResult } from '../src/sim/daily.js';
import { scoreFrom } from '../src/sim/score.js';
import { scoreFactor } from '../src/sim/modifiers.js';
import { waveCount } from '../src/sim/waves.js';
import { level } from '../src/sim/difficulty.js';
import { createState } from '../src/sim/state.js';
import { shareText, linkCode } from '../src/daily-ui.js';
import { LOCALE } from '../src/i18n.js';
import { CONFIG } from '../src/config.js';

// Results that a real match of the order of 2026-12-06 can give (QA 06.12.: only those go on the board).
const order = dailyOrder('2026-12-06T00:00:00Z');
const W = waveCount({ rules: 'campaign', mapId: order.mapId });
const L = level(order.difficulty).lives;
const f = scoreFactor(order.modifiers);
const base = { date: order.date, mapId: order.mapId };
const win = (lives, extra = {}) => ({ ...base, wave: W, lives, points: scoreFrom(W, lives, f), stars: 1, ...extra });
const loss = (wave, extra = {}) => ({ ...base, wave, lives: 0, points: scoreFrom(wave - 1, 0, f), stars: 0, ...extra });

test('a pasted message or link yields its code; broken and doubled codes are left out', () => {
  const a = encodeResult(win(6));
  const b = encodeResult(loss(12));
  const text = `Tagesbefehl ${order.date} · Welle ${W}\n●●◐●\n${a}\nhttps://x.example/games/supply-line/#tb=${b}\n${a}`;
  assert.deepEqual(findCodes(text).map((r) => r.points), [win(6).points, loss(12).points]);
  const broken = a.slice(0, -1) + (a.at(-1) === '0' ? '1' : '0');
  assert.deepEqual(findCodes(`code: ${broken}`), []);
  assert.deepEqual(findCodes(a.replace(`.${win(6).points}.`, '.9800.')), [], 'changed points break the checksum');
  assert.deepEqual(findCodes(null), []);
});

test('names are cleaned and short', () => {
  assert.equal(cleanName('  Anna\n  B. '), 'Anna B.');
  assert.equal(cleanName('x'.repeat(40)).length, CONFIG.daily.nameMax);
  assert.equal(cleanName(undefined), '');
});

test('a result fits the order only with the same date and map', () => {
  assert.equal(orderFit(order, win(1)), 'ok');
  assert.equal(orderFit(order, loss(3)), 'ok');
  assert.equal(orderFit(order, win(1, { date: '2026-12-05' })), 'day');
  assert.equal(orderFit(order, loss(2, { mapId: 'kohlental' })), 'map');
});

test('QA 06.12.: a code with a valid checksum but an impossible result does not fit the order', () => {
  // The QA case: wave 20 and 16 lives on Rostfluss · Eisern (15 waves, 10 lives).
  assert.equal(order.mapId, 'rostfluss');
  assert.equal(orderFit(order, { ...base, wave: 20, lives: 16, points: 2140, stars: 2 }), 'bad');
  assert.equal(orderFit(order, win(L + 1, { points: scoreFrom(W, L + 1, f) })), 'bad', 'more lives than the difficulty gives');
  assert.equal(orderFit(order, win(L)), 'ok', 'all lives is possible');
  assert.equal(orderFit(order, win(5, { points: win(5).points + 1 })), 'bad', 'points must match wave and lives');
  assert.equal(orderFit(order, win(5, { wave: W - 1, points: scoreFrom(W - 1, 5, f) })), 'bad', 'lives left means all waves held');
  assert.equal(orderFit(order, win(5, { stars: 0 })), 'bad', 'a win gives a star');
  assert.equal(orderFit(order, loss(4, { stars: 1 })), 'bad', 'a loss gives no star');
  assert.equal(orderFit(order, loss(4, { points: scoreFrom(4, 0, f) })), 'bad', 'the lost wave does not count');
  assert.equal(orderFit(order, loss(0, { points: 0 })), 'bad');
  const code = encodeResult({ ...base, wave: 20, lives: 16, points: 2140, stars: 2 });
  assert.equal(findCodes(code).length, 1, 'the checksum alone passes');
  assert.equal(addRival([], order, findCodes(code)[0], 'Jonas').length, 0, 'it does not go on the board');
  assert.equal(compareDaily(order, null, findCodes(code)[0]).fit, 'bad');
  assert.equal(dailyBoard(order, null, [{ ...findCodes(code)[0], name: 'Alt' }]).rows.length, 0, 'an old saved line drops out');
});

test('the result of a real daily match is plausible', () => {
  const s = createState(order.seed, order.mapId, order.difficulty, 'campaign', null, order.modifiers);
  s.daily = order; s.phase = 'lost'; s.wave = 9; s.lives = 0;
  assert.ok(dailyPlausible(dailyResult(s, 0)));
  s.phase = 'won'; s.wave = W; s.lives = 4;
  assert.ok(dailyPlausible(dailyResult(s, 2)));
});

test('the board keeps only this order, replaces a name or the same result, and drops the weakest above the limit', () => {
  let b = addRival([{ ...win(2, { date: '2026-12-05' }), name: 'Alt' }], order, win(3), 'Anna');
  assert.deepEqual(b.map((r) => r.name), ['Anna'], 'yesterday drops out');
  b = addRival(b, order, win(5), 'anna');
  assert.deepEqual(b.map((r) => [r.name, r.points]), [['anna', win(5).points]], 'same name (any case) replaces');
  b = addRival(b, order, win(5), 'Ben');
  assert.equal(b.length, 1, 'the same result twice is one line');
  assert.deepEqual(addRival(b, order, loss(2, { mapId: 'kohlental' }), 'C'), b, 'another map is not added');
  for (let i = 0; i < CONFIG.daily.rivalsMax + 2; i++) b = addRival(b, order, loss(2 + i), `P${i}`);
  assert.equal(b.length, CONFIG.daily.rivalsMax);
  assert.equal(b.at(-1).points, loss(5).points, '1 + 10 lines: the three weakest dropped');
});

test('the board ranks points, then lives, then wave; a full tie shares the rank', () => {
  const rivals = [{ ...win(5), name: 'A' }, { ...win(7), name: 'B' }, { ...loss(10), name: 'C' }];
  const board = dailyBoard(order, win(5), rivals);
  assert.deepEqual(board.rows.map((r) => [r.name || 'me', r.rank]), [['B', 1], ['me', 2], ['A', 2], ['C', 4]]);
  assert.equal(board.me.rank, 2);
  assert.equal(board.rivals, 3);
  assert.equal(dailyTarget(board).name, 'B');
  assert.equal(dailyTarget(dailyBoard(order, win(9), rivals)), null, 'first place: no target');
  assert.equal(dailyTarget(dailyBoard(order, null, rivals)).name, 'B', 'no own result: the leader is the target');
  assert.equal(dailyBoard(order, win(1, { date: '2026-12-05' }), []).me, null, 'yesterday is not on today’s board');
});

test('the comparison names the lead and the better value per row', () => {
  const c = compareDaily(order, win(8, { stars: 2 }), win(6, { stars: 2 }));
  assert.equal(c.fit, 'ok');
  assert.equal(c.lead, win(8).points - win(6).points);
  assert.deepEqual(c.rows.map((r) => r.better), ['me', null, 'me', null]);
  const none = compareDaily(order, null, win(6));
  assert.equal(none.lead, null);
  assert.ok(none.rows.every((r) => r.me === null && r.better === null));
  assert.equal(compareDaily(order, win(1), win(1, { date: '2026-12-01' })).fit, 'day');
});

test('the shared text carries the code and a link that opens the check', () => {
  const r = { ...win(6), series: '●●◐' };
  const code = encodeResult(r);
  const text = shareText(r, code, 'https://maulenthe.github.io/ipad-games/games/supply-line/');
  assert.ok(text.includes('●●◐'));
  assert.ok(text.endsWith(`/games/supply-line/#${CONFIG.daily.hashKey}=${code}`));
  assert.deepEqual(findCodes(text).map((x) => x.points), [win(6).points], 'code and link count once');
  // QA 06.12.: the points with the thousands mark like on the telegram (1.820, not 1820).
  const big = shareText({ ...r, points: 1820 }, code, 'https://x/');
  assert.ok(big.includes(new Intl.NumberFormat(LOCALE).format(1820)), big);
  assert.equal(findCodes(big).length, 1);
  assert.equal(linkCode(`#${CONFIG.daily.hashKey}=${code}`), code);
  assert.equal(linkCode('#other=1'), null);
  assert.equal(linkCode(''), null);
});

// QA-Spaß 06.12.: the points gap in play words („Jonas liegt 78 Punkte vorn = 3 ♥ mehr“).
import { dailyGap } from '../src/sim/daily.js';
import { gapText } from '../src/daily-ui.js';

test('the gap between two results is named in waves and lives', () => {
  assert.deepEqual(dailyGap(win(7), win(4)), { waves: 0, lives: 3 });
  assert.equal(gapText(dailyGap(win(7), win(4))), '3 ♥');
  assert.equal(gapText(dailyGap(loss(9), loss(8))), '1 Welle');
  assert.equal(gapText(dailyGap(loss(12), loss(8))), '4 Wellen');
  assert.equal(gapText(dailyGap(win(2), loss(W - 1))), '2 Wellen + 2 ♥', 'a win holds the lost wave and the last one');
  assert.equal(gapText(dailyGap(win(4), win(4))), '');
  assert.equal(gapText(null), '');
  const c = compareDaily(order, win(4), win(7));
  assert.deepEqual(c.gap, { waves: 0, lives: -3 });
  const lead = (win(7).points - win(4).points) / (CONFIG.score.perLife * f);
  assert.equal(Math.round(lead), 3, 'the gap explains the points');
});

test('POLISH (QA 07.12.): the end screen names the target result in waves and ♥ like „Welle 12 von 15“', async () => {
  const { dailyRankText } = await import('../src/daily-ui.js');
  assert.equal(dailyRankText({ rank: 2, n: 3, name: 'Werkmeister', them: { wave: 15, lives: 2 } }), 'Tafel heute: Platz 2 von 3 · Werkmeister: Sieg mit 2 ♥');
  assert.equal(dailyRankText({ rank: 2, n: 2, name: 'Jonas', them: { wave: 13, lives: 0 } }), 'Tafel heute: Platz 2 von 2 · Jonas: bis Welle 13');
  assert.equal(dailyRankText({ rank: 1, n: 2, name: '', them: null }), 'Tafel heute: Platz 1 von 2');
});

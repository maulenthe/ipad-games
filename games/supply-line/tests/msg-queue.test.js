// UX U6 „Eine Meldung zur Zeit“ (CEO/Gesellschafter 03.12.): one toast at a time on one place.
// A reply to the player's tap shows at once; information waits for its turn and while a card holds the place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createMsgQueue, offerMsg, pumpMsg, holdMsg, clearMsgs } from '../src/msgqueue.js';

const O = CONFIG.toast.queue;
const info = (text, ms = 3000) => ({ text, ms, info: true });
const reply = (text, ms = 2000) => ({ text, ms, info: false });

test('two info messages show one after the other, never together', () => {
  const q = createMsgQueue();
  assert.equal(offerMsg(q, info('Rang I'), 0, false, O), 'show');
  assert.equal(offerMsg(q, info('Saboteur'), 1, false, O), 'wait');
  assert.equal(q.cur.text, 'Rang I');
  assert.equal(pumpMsg(q, 2.9, false), null, 'the first one still shows');
  assert.equal(pumpMsg(q, 3, false), 'show');
  assert.equal(q.cur.text, 'Saboteur');
  assert.equal(q.cur.until, 6, 'the waiting toast gets its full time');
  assert.equal(pumpMsg(q, 6, false), 'hide');
  assert.equal(q.cur, null);
});

test('a reply shows at once; the info toast it cut comes back with its time left', () => {
  const q = createMsgQueue();
  offerMsg(q, info('Herausforderung', 4000), 0, false, O);
  assert.equal(offerMsg(q, reply('Gebaut: Armbrust', 1200), 1, false, O), 'show');
  assert.equal(q.cur.text, 'Gebaut: Armbrust');
  assert.equal(q.wait[0].text, 'Herausforderung');
  assert.equal(q.wait[0].ms, 3000);
  assert.equal(pumpMsg(q, 2.2, false), 'show');
  assert.equal(q.cur.text, 'Herausforderung');
});

test('a reply replaces a reply; an info toast with little time left does not come back', () => {
  const q = createMsgQueue();
  offerMsg(q, reply('Zu wenig Gold'), 0, false, O);
  offerMsg(q, reply('Gebaut: Depot'), 0.5, false, O);
  assert.equal(q.cur.text, 'Gebaut: Depot');
  assert.equal(q.wait.length, 0);
  offerMsg(q, info('Welle 3 geschafft', 2000), 3, false, O);
  offerMsg(q, reply('Gebaut: Mine'), 3 + 2 - O.rest / 2, false, O);
  assert.equal(q.wait.length, 0, `less than ${O.rest} s left: the info toast ends`);
});

test('info waits while a card holds the place, a reply does not', () => {
  const q = createMsgQueue();
  assert.equal(offerMsg(q, info('Rang I'), 0, true, O), 'wait');
  assert.equal(pumpMsg(q, 5, true), null, 'stage card open: nothing shows');
  assert.equal(offerMsg(q, reply('Zu wenig Gold'), 5, true, O), 'show');
  assert.equal(pumpMsg(q, 8, false), 'show');
  assert.equal(q.cur.text, 'Rang I');
});

test('the same text is not added twice; the queue keeps the newest messages', () => {
  const q = createMsgQueue();
  offerMsg(q, info('A'), 0, false, O);
  assert.equal(offerMsg(q, info('A'), 0.5, false, O), 'drop');
  for (const x of ['B', 'C', 'D', 'E']) offerMsg(q, info(x), 1, false, O);
  assert.equal(offerMsg(q, info('E'), 1, false, O), 'drop');
  assert.deepEqual(q.wait.map((m) => m.text), ['C', 'D', 'E'].slice(-O.max));
  assert.equal(offerMsg(q, reply('Gebaut'), 2, false, O), 'show');
  assert.equal(offerMsg(q, reply('Gebaut'), 2.5, false, O), 'drop');
  assert.equal(q.cur.until, 4.5, 'the same tap again keeps the toast longer');
});

test('a window holds the toast with its time left; a new match clears everything', () => {
  const q = createMsgQueue();
  offerMsg(q, info('Ein Feld ist leer', 4000), 0, false, O);
  holdMsg(q, 1);
  assert.equal(q.cur, null);
  assert.equal(q.wait[0].ms, 3000);
  clearMsgs(q);
  assert.equal(q.wait.length, 0);
  assert.equal(pumpMsg(q, 2, false), null);
});

test('ui.js shows toasts through the queue under the goal bar, the tip waits; main.js pumps every frame', () => {
  const ui = readFileSync(new URL('../src/toastview.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'), /createToasts\(root, \{ goalBtn, bossBar, bossCard, reportChip, unlockCard, banner, hint \}, \(\) => modal\)/);
  assert.match(ui, /offerMsg\(msgs, \{ text, ms, bad, info: soft, tag \}/);
  assert.match(ui, /for \(const node of \[goalBtn, bossBar, bossCard\]\)/);
  assert.match(ui, /hint\.classList\.add\('yield'\)/);
  assert.match(css, /\.hint\.yield \{ visibility: hidden; \}/);
  assert.match(main, /ui\.tickToasts\(\);/);
  // the first match has no challenge toast; the tempo note waits while a card is open
  assert.match(main, /!tutorialActive\(\) && playedBefore\(\)\) lines\.push/);
  assert.match(main, /!ui\.cardOpen\(\) && !tutorialActive\(\) && performance\.now\(\) >= quietUntil/);
});

// QA 07.12. (Kohlental W1, Frostsee W15): the tempo note of the build phase came back during the wave with its rest time.
test('a tagged message leaves queue and screen when its phase ends', async () => {
  const { createMsgQueue, offerMsg, dropMsgs } = await import('../src/msgqueue.js');
  const opts = { max: 4, rest: 0.5 };
  const q = createMsgQueue();
  offerMsg(q, { text: 'Tempo', ms: 3600, info: true, tag: 'build' }, 0, false, opts);
  offerMsg(q, { text: 'Gebaut', ms: 2000, info: false }, 1, false, opts); // a reply interrupts: the note waits
  assert.equal(q.cur.text, 'Gebaut');
  assert.equal(q.wait[0].text, 'Tempo');
  offerMsg(q, { text: 'Rang', ms: 2000, info: true }, 1, false, opts);
  assert.equal(dropMsgs(q, 'build'), false, 'the reply on screen stays');
  assert.deepEqual(q.wait.map((m) => m.text), ['Rang'], 'the note is gone, other info waits');
  offerMsg(q, { text: 'Tempo 2', ms: 3600, info: true, tag: 'build' }, 9, false, opts);
  assert.equal(q.cur?.text, 'Tempo 2');
  assert.equal(dropMsgs(q, 'build'), true, 'the note on screen ends at once');
  assert.equal(q.cur, null);
});

test('the call bonus stands in the wave banner, not in a toast (QA 07.12.)', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /showToast\(t\('Rufbonus/);
  assert.match(main, /ui\.dropToasts\('build'\);/);
  assert.match(main, /buildSpeedNote, 3600, false, true, 'build'\)/);
});

// POLISH 2 (tests/tap-cover.mjs, Messingküste W1): the start toast lay on the wave banner „Welle 1“.
test('the wave banner takes the place: info waits with its time left, a reply ends', async () => {
  const { createMsgQueue, offerMsg, yieldMsg, pumpMsg } = await import('../src/msgqueue.js');
  const opts = { max: 4, rest: 1 };
  const q = createMsgQueue();
  assert.equal(yieldMsg(q, 0, 1), false, 'nothing on screen');
  offerMsg(q, { text: 'Herausforderung', ms: 5000, info: true }, 0, false, opts);
  assert.equal(yieldMsg(q, 2, 1), true);
  assert.equal(q.cur, null);
  assert.equal(q.wait[0].text, 'Herausforderung');
  assert.equal(q.wait[0].ms, 3000, 'it keeps its time left');
  assert.equal(pumpMsg(q, 3, true), null, 'it waits while the banner shows');
  assert.equal(pumpMsg(q, 4, false), 'show');
  assert.equal(q.cur.text, 'Herausforderung');
  offerMsg(q, { text: 'Zu wenig Gold', ms: 2000, info: false }, 10, false, opts);
  assert.equal(yieldMsg(q, 10.5, 1), true);
  assert.deepEqual(q.wait.map((m) => m.text), [], 'a reply does not come back');
  offerMsg(q, { text: 'Rang', ms: 2000, info: true }, 20, false, opts);
  yieldMsg(q, 21.5, 1);
  assert.equal(q.wait.length, 0, 'a short rest does not come back');
});

// QA 07.12. (Salzküste W10): „★ verloren“ came one wave late and the old „★ in Gefahr“ warning came back first.
test('the lost star replaces the risk warning at once, also while a card blocks', async () => {
  const { createMsgQueue, offerMsg, replaceMsg, holdMsg, pumpMsg } = await import('../src/msgqueue.js');
  const opts = { max: 4, rest: 0.5 };
  const q = createMsgQueue();
  offerMsg(q, { text: 'Rang', ms: 3000, info: true }, 0, false, opts);
  offerMsg(q, { text: 'in Gefahr', ms: 3200, info: true, tag: 'star' }, 0.5, false, opts); // waits behind the rank
  holdMsg(q, 1); // a window: the rank goes back to the queue
  assert.equal(replaceMsg(q, { text: 'verloren', ms: 3200, bad: true, tag: 'star' }, 1.5, opts), 'show');
  assert.equal(q.cur.text, 'verloren', 'shows at once');
  assert.ok(!q.wait.some((m) => m.tag === 'star'), 'the warning never comes back');
  for (let s = 2; s < 20; s += 0.5) { pumpMsg(q, s, false); assert.notEqual(q.cur?.text, 'in Gefahr'); }
  const watch = readFileSync(new URL('../src/watchers.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 14
  assert.match(watch, /ui\.replaceToast\(text, 3200, true, 'star'\)/);
});

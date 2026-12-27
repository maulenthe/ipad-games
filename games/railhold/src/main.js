import { CONFIG } from './config.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { newGame, price } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { step } from './sim/step.js';
import { createFx } from './fx.js';
import { createGuide } from './guide.js';
import { createHand } from './hand.js';
import { createRenderer } from './render.js';
import { createUi } from './ui.js';
import { cutSheet, loadArt } from './assets.js';
import { TEXT } from './text.js';
import { harden, installSmoke } from './check.js';

const $ = (id) => document.getElementById(id), canvas = $('game');
const saver = createSaver(CONFIG.slug), meta = saver.meta(), fx = createFx(), at = { x: 0, y: 0 };
// pick = the card of the special choice that is chosen but not yet taken
// sheet: '' = the game is on the screen · title | menu | manual | ask:<what> = a sheet lies over it and the game stands still
// news = a line about what just happened (breach, gold of the last attack) · sellSure = the tower whose sale waits for a second tap
const ui = { sheet: 'title', speed: meta.speed, pick: -1, saved: false, note: '', back: 'title', news: '', newsT: 0, sellSure: null, sellT: 0, choiceAge: 0, choiceOk: false };
let state = saver.load(), finger = null, lastFrame = 0, savedAt = 0;
if (saver.broken && !state) ui.note = TEXT.dropped;
if (state && (state.phase === 'won' || state.phase === 'lost' || (state.phase === 'intro' && !state.towers.length))) state = null;
ui.saved = !!state;
let dice = 0; // the check plays the same game in every window
const fresh = (guided = !meta.guided) => newGame(dice || (Date.now() & 0xffff), guided);
if (!state) state = fresh();

const guide = createGuide(meta, () => saver.keep(meta));
const hand = createHand({ get: () => state, fx, hint: (t, kind) => { hud.toast(t, kind); guide.wrong(); }, changed: () => { saver.save(state); hud.hush(); } });
let seenBreach = 0, seenRound = 0, fingers = 0;
/** What the game has already said about this state (a loaded game does not repeat old news). */
const caughtUp = () => { seenBreach = state.stats.breach?.id ?? 0; seenRound = state.stats.last?.n ?? 0; ui.news = ''; ui.sellSure = null; ui.choiceAge = 0; ui.choiceOk = false; };
const view = createRenderer($('valley'), canvas, fx, hand);
caughtUp();
const idle = () => { hand.cancel(); hand.selected = 0; hand.picked = null; hand.armed = null; finger = null; };
/** Starts a new game. `guided` = with the intro (always for a player who has not finished it). */
function begin(guided) { state = fresh(guided || !meta.guided); ui.sheet = ''; ui.saved = false; ui.note = ''; ui.speed = meta.speed = 1; saver.keep(meta); savedAt = 0; idle(); guide.begin(); caughtUp(); fx.list.length = 0; saver.clear(); }
const running = () => state.phase === 'play' || state.phase === 'reward' || (state.phase === 'intro' && state.towers.length > 0);
const open = () => !ui.sheet && (state.phase === 'play' || state.phase === 'intro');

const ACT = {
  play: () => begin(),
  resume: () => { ui.sheet = ''; },
  fresh: () => { ui.sheet = 'ask:fresh'; ui.back = 'title'; },
  manual: () => { ui.back = ui.sheet; ui.sheet = 'manual'; },
  closeManual: () => { ui.sheet = ui.back; },
  menu: () => { idle(); ui.sheet = 'menu'; saver.save(state); },
  go: () => { ui.sheet = ''; },
  restart: () => { if (running()) { ui.sheet = 'ask:restart'; ui.back = 'menu'; } else begin(); },
  intro: () => { if (running()) { ui.sheet = 'ask:intro'; ui.back = 'menu'; } else begin(true); },
  yes: (what) => begin(what === 'intro'),
  no: () => { ui.sheet = ui.back; },
  home: () => { if (state.phase === 'won' || state.phase === 'lost') state = fresh(); else saver.save(state); ui.saved = running(); ui.sheet = 'title'; idle(); },
  again: () => begin(),
  skip: () => { applyAction(state, { type: 'guide', on: false }); meta.guided = true; saver.keep(meta); saver.save(state); },
  reload: () => location.reload(),
  speed: () => { ui.speed = meta.speed = ui.speed === 1 ? 2 : 1; saver.keep(meta); },
  cut: () => { applyAction(state, { type: 'remove', line: hand.selected }); hand.selected = 0; saver.save(state); },
  up: () => { if (applyAction(state, { type: 'up', tower: hand.picked })) saver.save(state); else hud.refuse(); }, // its sheet names the missing gold and keeps counting
  // Selling asks first: the second tap within a few seconds sells.
  sell: () => { if (ui.sellSure !== hand.picked) { ui.sellSure = hand.picked; ui.sellT = 4; return; } ui.sellSure = null; if (applyAction(state, { type: 'sell', tower: hand.picked })) hand.picked = null; saver.save(state); },
  closeTower: () => { hand.picked = null; },
  // A tap on a card (or its place on the map) only chooses it; „Nehmen“ takes it, because it cannot be undone.
  // The special choice takes a tap only after it has been on the screen for a moment with no finger down.
  reward: (pick) => { if (ui.choiceOk) ui.pick = Number(pick); },
  take: () => { if (ui.pick >= 0 && applyAction(state, { type: 'reward', pick: ui.pick })) saver.save(state); },
  lift: (kind, e) => {
    if (finger !== null || !open()) return;
    guide.seen();
    if (kind === 'line') { for (const d of state.depots) fx.snap(d.id); hud.toast(TEXT.lineFrom); return; } // a line begins at a depot: show where
    if (kind === 'shell' && !state.depots.some((d) => d.ware === kind)) { hud.toast(TEXT.noShell, kind); return; }
    if (hand.armed === kind) { hand.armed = null; return; }
    if (state.gold < price(state, kind)) { hud.toast(TEXT.noGold(Math.ceil(price(state, kind) - state.gold)), kind); guide.wrong(); return; }
    finger = e.pointerId; view.toWorld(e.clientX, e.clientY, at); hand.lift(kind, at.x, at.y);
  },
};
const act = (name, arg, e) => { if (!hud.manual.act(name, arg)) ACT[name]?.(arg, e); };
const hud = createUi($('ui'), act, view);

canvas.addEventListener('pointerdown', (e) => {
  view.toWorld(e.clientX, e.clientY, at);
  if (state.phase === 'reward' && !ui.sheet) { const i = view.offerAt(state, at.x, at.y); if (i >= 0) ACT.reward(i); return; }
  if (finger !== null || !open()) return;
  finger = e.pointerId; hand.down(at.x, at.y);
});
addEventListener('pointermove', (e) => { if (e.pointerId === finger) { view.toWorld(e.clientX, e.clientY, at); hand.move(at.x, at.y); } });
addEventListener('pointerup', (e) => { if (e.pointerId === finger) { finger = null; hand.up(hand.dragging() && hud.onBar(e.clientX, e.clientY)); } });
for (const [type, d] of [['pointerdown', 1], ['pointerup', -1], ['pointercancel', -1]]) addEventListener(type, () => { fingers = Math.max(0, fingers + d); }, true);
addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = null; hand.cancel(); } });
// No zoom, no page scroll, no text selection, no long-press menu. Lists inside a sheet may scroll.
for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(type, (e) => { if (e.target === canvas || (type !== 'touchstart' && !e.target.closest?.('.list'))) e.preventDefault(); }, { passive: false });
addEventListener('resize', () => view.resize());

/** The app goes to the background, the device is locked or turned upright: the game stands still and is saved. */
function away() {
  if (!ui.sheet && running()) ACT.menu(); else saver.save(state);
}
document.addEventListener('visibilitychange', () => { fingers = 0; if (document.hidden) away(); });
addEventListener('pagehide', away);
addEventListener('blur', away);
matchMedia('(orientation: portrait)').addEventListener('change', (e) => { if (e.matches) away(); });

const stopped = () => !!ui.sheet || state.phase !== 'play';
function update() {
  step(state); fx.take(state._ev, state);
  if (state.phase !== 'play') { idle(); saver.save(state); if (state.phase === 'won' || state.phase === 'lost') saver.clear(); }
  if (state.t - savedAt > 5 || state.t < savedAt) { savedAt = state.t; saver.save(state); if (state.wave > 0) saver.healthy(); }
}
/** The intro and the tips look at the game once per frame. */
function coach(dt) {
  if (ui.sheet) return;
  if (state.phase !== 'reward') ui.pick = -1;
  ui.choiceAge = state.phase === 'reward' ? ui.choiceAge + dt : 0;
  ui.choiceOk = state.phase === 'reward' && (ui.choiceOk || (ui.choiceAge >= CONFIG.choiceWait && (fingers === 0 || ui.choiceAge >= CONFIG.choiceMax)));
  if (ui.sellSure && ((ui.sellT -= dt) <= 0 || ui.sellSure !== hand.picked)) ui.sellSure = null;
  if (ui.news && (ui.newsT -= dt) <= 0) ui.news = '';
  const b = state.stats.breach, r = state.stats.last;
  if (b && b.id !== seenBreach) { seenBreach = b.id; if (!state.guide) { ui.news = TEXT.breach(b); ui.newsT = CONFIG.tips.news; } }
  else if (r && r.n !== seenRound) { seenRound = r.n; if (!state.guide && !ui.news) { ui.news = TEXT.round(r); ui.newsT = CONFIG.tips.news; } }
  if (state.guide || !ui.news) guide.update(dt, state);
  if (guide.over) { guide.over = false; applyAction(state, { type: 'guide', on: false }); saver.save(state); }
}
const loop = createLoop({
  tickRate: CONFIG.tickRate,
  getSpeed: () => (stopped() ? 0 : hand.active() ? CONFIG.dragSpeed : ui.speed),
  update,
  render(alpha) {
    const now = performance.now(), dt = Math.max(0, Math.min(0.05, (now - lastFrame) / 1000)); lastFrame = now;
    frame(dt, alpha);
  },
});
/** One picture: the intro looks at the game, the valley is drawn, the DOM follows. */
function frame(dt, alpha = 0) {
  if (state._ev.length) fx.take(state._ev, state);
  coach(dt);
  view.view.pick = ui.pick;
  view.draw(state, alpha, dt, stopped(), ui.sheet ? null : guide);
  hud.update(state, ui, hand, guide);
}

// No unhandled errors: the game stands still and says so. The save stays; if the game breaks twice in a row,
// the saved game is dropped (engine/save.js), so nobody hangs in this message.
let broken = false;
function trouble() {
  if (broken) return; broken = true;
  ui.note = saver.crashed() ? TEXT.errorDropped : TEXT.error; ui.sheet = 'error';
}
addEventListener('error', trouble); addEventListener('unhandledrejection', trouble);

$('rotate').append(TEXT.rotate);
view.resize(); hud.setSprites(view.sprites);
loop.start();
loadArt(['valley', 'towers', 'depots', 'title', 'yards', 'terrain']).then((art) => {
  if (!Object.keys(art).length) return;
  view.setArt(art, { towers: art.towers && cutSheet(art.towers, 3), depots: art.depots && cutSheet(art.depots, 4), yards: art.yards && cutSheet(art.yards, 3), terrain: art.terrain && cutSheet(art.terrain, 3) });
  hud.setSprites(view.sprites);
  if (art.title) hud.setTitleArt(art.title);
});

// Hook for the smoke test and the scenes (scripts/smoke.mjs, scenes.mjs). Nothing on the screen leads here.
window.__game = {
  get state() { return state; }, set state(s) { state = s; ui.sheet = ''; idle(); guide.begin(); caughtUp(); },
  ui, meta, hand, view, fx, guide, saver, hud, act, away, update, frame, stopped, harden, set dice(n) { dice = n; },
  /** A player who starts for the very first time. */
  reset() { meta.guided = false; meta.tips = {}; saver.keep(meta); saver.clear(); state = fresh(); ui.sheet = 'title'; ui.saved = false; ui.note = ''; ui.speed = meta.speed = 1; ui.pick = -1; idle(); guide.begin(); caughtUp(); fx.list.length = 0; fingers = 0; },
};
installSmoke(window.__game);

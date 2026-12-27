// Wires everything together: state, loop, finger, renderer, DOM layer, save, the guided first run.
import { CONFIG } from './config.js';
import { TEXT } from './texts.js';
import { createLoop } from './engine/loop.js';
import { createSaver } from './engine/save.js';
import { createStick } from './engine/stick.js';
import { createState, addUnit } from './sim/state.js';
import { applyAction } from './sim/actions.js';
import { recalc } from './sim/mods.js';
import { owned, boardBlock, canBuy } from './sim/shop.js';
import { step, beginWave } from './sim/step.js';
import { setEmitter } from './sim/events.js';
import { finishRun, coreOpen, dangerOpen, menuOpen, newMeta } from './sim/meta.js';
import { advise } from './sim/advice.js';
import { bossAhead, bossOf, secondsLeft, waveDef } from './sim/waves.js';
import { createRenderer } from './render.js';
import { createFx } from './fx.js';
import { createUi } from './ui.js';
import { createGuide } from './guide.js';
import { createSound } from './sound.js';
import { createBuzz } from './haptics.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const fx = createFx();
const saver = createSaver(CONFIG.save.slug);
const store = (() => { try { return window.localStorage; } catch { return null; } })();
const sound = createSound({ storage: store, makeContext: () => {
  const C = window.AudioContext || window.webkitAudioContext;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ } // the ring switch silences it
  return C ? new C() : null;
} });
const buzz = createBuzz();
const stick = createStick(CONFIG.stick);
const guide = createGuide();
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'); // "Bewegung reduzieren": no jolt, nothing pulses
// Every event of the sim goes to the picture; in a real run also to the sound and the haptics (the title stays quiet).
function on(kind, x, y, a, b) {
  fx.on(kind, x, y, a, b);
  if (mode !== 'game') return;
  if (kind === 'coreHit') tip('safe'); else if (kind === 'hit') tip('hit'); // what the white ring and the white flash mean
  sound.on(kind, x, y, a, b);
  buzz(kind);
}
setEmitter(on);
const WARN_TICKS = Math.round(CONFIG.feel.warn * CONFIG.tickRate);
let warned = -1, ticked = 0; // spawn index of the boss that was announced · last second of the clock that ticked

const meta = saver.loadMeta();        // lasting progress: open cores, records, what was explained
const pick = { ...meta.last };        // core and danger level of the next run
const NONE = { cores: [], danger: -1, record: false };
let state = null;
let mode = 'title';      // title | game
// What lies over the game: '' | menu | manual | ask | end | error. While `paused`, neither the sim nor the clock of the picture runs.
let sheet = '', paused = false;
let time = 0, lastFrame = performance.now(), endTimer = 0, slowFrames = 0, lastRoll = 0;
let endShow = null;      // the end scene is running: shows the end sheet at once
let held = false;        // the guided run holds the first wave until the finger has pulled
// Lines that are said once (CONFIG.tips), one at a time: `tips` = keys that wait, `note` = the one on the plate now:
// { text, icon, since, until } – in a wave it goes after `until` (seconds of `time`); in the shop (`until` 0) it stays
// until the player taps something.
const tips = [];
let note = null;
let okGoal = false;      // guided run: the player has said yes to the step that waits (its button, or a touch on the field)
let said = '';           // what the plate shows now (so the DOM is touched only on a change)
// What the shop shows (selected unit id, selected offer) and what the renderer needs besides the state.
const view = { selected: null, offer: -1, stick, inShop: false, needBuy: false, calm: false, guide: { mark: '', t: 0, bold: false } };
const how = { lookup: false, page: 0, tab: 'units', from: '' }; // "So spielst du": where it stands and what lay under it

document.querySelector('.rotate-hint span').textContent = TEXT.rotate;
const ui = createUi(document.getElementById('ui'), { iconUrl: renderer.iconUrl, drawMini: renderer.drawMini, drawHelp: renderer.drawHelp, act });
const setMode = (m) => { ui.setMode(m); said = ''; };

/** A quiet show match behind the title: the core cannot fall, it draws slow curves, the wave repeats. */
function demoState() {
  const s = createState((Math.random() * 1e9) | 0, { demo: true });
  s.units = [];
  for (const t of CONFIG.demo.units) addUnit(s, t);
  recalc(s);
  s.wave = CONFIG.demo.wave;
  beginWave(s);
  return s;
}

const showTitle = () => ui.title(!!saver.load(), meta, pick, sound.muted);

function toTitle() {
  clearTimeout(endTimer); endShow = null;
  mode = 'title'; sheet = ''; paused = false; view.selected = null; view.offer = -1; view.inShop = held = false; note = null; tips.length = 0;
  guide.reset(); stick.clear(); fx.reset();
  state = demoState();
  setMode('title');
  showTitle();
}

function startGame(loaded) {
  clearTimeout(endTimer); endShow = null;
  mode = 'game'; sheet = ''; paused = false; note = null; tips.length = 0; okGoal = false;
  fx.reset();
  if (!loaded) { // the choice on the title is the start of the next run, too
    if (!menuOpen(meta) || !meta.guided) { pick.core = 'prisma'; pick.danger = 0; }
    if (!coreOpen(meta, pick.core)) pick.core = 'prisma';
    pick.danger = Math.min(pick.danger, dangerOpen(meta, pick.core));
    meta.last = { ...pick };
    saver.saveMeta(meta);
  }
  // The first run ever is the guided one: it forgives (sim) and says one sentence at a time (guide.js).
  state = loaded ?? createState((Math.random() * 1e9) | 0, { core: pick.core, danger: pick.danger, intro: !meta.guided });
  if (state.intro && !meta.guided) { guide.begin(state); meta.seen.runner = true; } else guide.reset(); // the guide itself shows the first enemies
  guided();
  ui.clear();
  if (state.phase === 'won') { sheet = 'end'; setMode('end'); ui.end(state, NONE, null); } // a won run waits for "Endlos" or a new run
  else if (state.wave === 1) { saver.save(state); startWave(); } // a run begins on the field, not in the shop
  else enterShop();
}

/** The guide is through (or skipped): this is remembered for good. */
function guided() {
  if (!guide.done || meta.guided) return;
  meta.guided = true;
  saver.saveMeta(meta);
}

const boughtNow = () => state.shop.offers.some(o => o.sold);
const canBuyAny = () => state.shop.offers.some((o, i) => canBuy(state, i));

function enterShop() {
  fx.finaleOn = false;
  view.selected = null; view.offer = -1; note = null; tips.length = 0;
  saver.save(state);
  saver.healthy();
  ui.clear();
  // The app was closed in the middle of this wave: say that it begins anew.
  if (meta.inWave === state.wave) tip('again');
  if (meta.inWave) { meta.inWave = 0; saver.saveMeta(meta); }
  // Said once, the first time it matters (the guided first shop has its own sentences).
  if (!guide.on) {
    if (state.units.some(u => u.dealt > 0)) tip('dealt');
    if (state.shop.offers.some(o => o.kind === 'unit' && owned(state, o.type))) tip('star');
    if (state.wave >= 4) tip('prices');
  }
  showShop(true);
  setMode('shop');
}

function showShop(fresh) {
  view.inShop = true;
  view.needBuy = guide.on && state.wave === 2 && !boughtNow() && canBuyAny(); // guided run: first a card, then the wave
  ui.shop(state, view, fresh);
}

function startWave() {
  const hurt = !!state.last && state.last.damage > 0 && state.last.wave === state.wave - 1; // the wave before cost life
  if (!applyAction(state, { type: 'startWave' })) return; // not saved: a save always holds the shop before a wave
  view.selected = null; view.offer = -1; view.inShop = false; warned = -1; ticked = 0; note = null; tips.length = 0;
  stick.clear();
  setMode('wave');
  held = guide.hold();
  if (!held) ui.banner(state); // the guided first wave shows its number when it really begins
  ui.refill(hurt); // the life fills up where the player can see it
  // What counts in a boss wave is said every time; a new enemy kind is named once (before anything else: it comes now).
  const boss = bossOf(state.wave, state.danger);
  if (boss) { meta.seen[boss] = true; tip('boss'); }
  const fresh = Object.keys(waveDef(state.wave, state.danger).mix).find(t => !meta.seen[t]);
  if (fresh) tip(fresh);
  if (hurt) tip('refill');
  // Remember that this wave runs: if the app is closed now, the shop says so when it comes back.
  meta.inWave = state.wave; saver.saveMeta(meta);
}

/** A line that is said once waits for its turn (those in `EVERY` are said every time they happen). */
const EVERY = { again: true, boss: true };
function tip(key) {
  if ((meta.seen[key] && !EVERY[key]) || tips.includes(key) || tips.length >= CONFIG.tips.max) return;
  tips.push(key);
}
/** The line on the plate has stood its time: only now it counts as said (a line that a wave end cut off comes again). */
function read() {
  if (!note || EVERY[note.key] || meta.seen[note.key]) return;
  meta.seen[note.key] = true; saver.saveMeta(meta);
}
/** The text and sign of a line. */
function tipText(key) {
  if (CONFIG.enemies[key]) return { text: TEXT.tips.foe(TEXT.enemies[key].name, TEXT.enemies[key].tip), icon: renderer.iconUrl('enemy', key, 28) };
  const T = TEXT.tips;
  if (key === 'boss') { const b = bossOf(state.wave, state.danger); return { text: T.boss(TEXT.enemies[b].name), icon: renderer.iconUrl('enemy', b, 28) }; }
  return { text: key === 'again' ? T.again(state.wave) : T[key], icon: '', mark: key === 'fade' ? 'fade' : '' };
}

/** What the guide needs to see (reused: nothing is allocated per frame). */
const see = { phase: '', wave: 0, ok: false, pulling: false, foes: 0, kills: 0, lying: 0, collected: 0, left: 0, marks: false, offer: -1, afford: false, bought: false, unit: false, canBuy: false };
const FADING = (CONFIG.economy.fade - CONFIG.economy.blink) * CONFIG.tickRate; // from this age on a light on the field runs out
function look() {
  const rt = state.rt, shop = state.phase === 'shop';
  see.phase = state.phase; see.wave = state.wave; see.ok = okGoal; see.pulling = !!(stick.vx || stick.vy); see.foes = rt.alive;
  see.kills = state.stats.kills; see.collected = state.last ? state.last.collected : 0; see.left = secondsLeft(state);
  see.lying = 0; see.marks = false;
  let fading = false;
  for (let i = 0; i < rt.shardTop; i++) { const s = rt.shards[i]; if (s.alive && !s.pull) { see.lying++; if (rt.waveTick - s.born > FADING) fading = true; } }
  // The first light that runs out: said now, while it can be seen (before any line that waits), with a ring on it.
  if (fading && !meta.seen.fade && !tips.includes('fade') && !(note && note.key === 'fade') && !(state.intro && state.wave === 1)) tips.unshift('fade');
  // The Gegen-Kern moves the frame in for the first time.
  if (rt.inset > 0 && !meta.seen.shrink && !tips.includes('shrink') && !(note && note.key === 'shrink')) tips.unshift('shrink');
  for (const m of rt.marks) if (m.alive) see.marks = true;
  see.offer = view.offer; see.afford = shop && canBuy(state, view.offer); see.bought = shop && boughtNow(); see.canBuy = shop && canBuyAny();
  see.unit = shop && state.shop.offers.some(o => o.sold && o.kind === 'unit');
  return see;
}

/** The sentence of a step of the guided run. */
function guideText(id) {
  const G = TEXT.guide, o = state.shop.offers[view.offer];
  switch (id) {
    case 'move': return guide.bold ? G.moveAgain : G.move;
    case 'mate': return G.mate(TEXT.units[state.units[0].type].name);
    case 'unit': return G.unit(TEXT.units[state.units[0].type].name);
    case 'light': return guide.bold ? G.lightAgain : G.light;
    case 'pick': return o && !o.sold ? G.pickOther : G.pick; // a card is chosen that cannot be paid
    case 'buy': return o && o.kind === 'unit' ? G.buyUnit(TEXT.units[o.type].name) : G.buyItem;
    case 'go': return boughtNow() ? G.go : G.poor;
    default: return G[id];
  }
}

/** One message at a time, always on the same plate: the step of the guide, else a line that is said once. */
function talk() {
  let text = null, bold = false, icon = '', mark = '', arg = 0, ok = '';
  const wave = state.phase === 'wave';
  const id = guide.id();
  if (!id && !note && !tips.length) { // nothing to say (the usual frame): no string is built
    if (said !== 'quiet') { said = 'quiet'; ui.say(null); ui.mark(''); }
    return;
  }
  if (id) {
    // A step that holds the wave stands large on the field; in a running wave the sentence stands in the band of the
    // numbers. The way out of the guide is in the menu.
    text = guideText(id); bold = guide.bold; mark = guide.mark();
    ok = id === 'goal' ? TEXT.next : id === 'mate' ? TEXT.ok : '';
    if (id === 'star' && !meta.seen.star) { meta.seen.star = true; saver.saveMeta(meta); }
    if (mark === 'card') arg = Math.max(0, state.shop.offers.findIndex((o, i) => canBuy(state, i)));
  } else {
    // The guide is silent: the next line that waits takes the plate (in a wave for a few seconds, in the shop until a tap).
    if (note && note.until && time > note.until) { read(); note = null; }
    if (!note && tips.length && !guide.on) {
      const key = tips.shift();
      // A line about the start of a wave (its boss, a new enemy, the full life) is said in its first seconds – or next time.
      const late = wave && (key === 'boss' || key === 'refill' || CONFIG.enemies[key]) && state.rt.waveTick > CONFIG.tips.start * CONFIG.tickRate;
      if (!late && (!meta.seen[key] || EVERY[key])) note = { ...tipText(key), key, since: time, until: wave ? time + CONFIG.tips.time : 0 };
    }
    if (note) { text = note.text; icon = note.icon; }
  }
  const key = `${text}|${bold}|${mark}|${arg}`;
  if (key === said) return;
  said = key;
  ui.say(text, { guide: !!id, bold, icon, ok, band: wave && !guide.hold() });
  ui.mark(mark, arg);
}

/** Once per frame of a wave or the shop: the guided run moves on, then the plate shows what is to be said. */
function says(dt) {
  if (guide.update(dt, look())) {
    okGoal = false; // every step that waits wants its own yes
    guided();
    if (held && !guide.hold()) { held = false; ui.banner(state); }
    if (view.inShop && view.needBuy !== (guide.on && state.wave === 2 && !boughtNow() && canBuyAny())) showShop(false);
  }
  talk();
}

function dispatch(action) {
  const ok = applyAction(state, action);
  if (ok) saver.save(state);
  return ok;
}

/** Buys offer `i`; the card flies to its slot (an item: to the values). */
function buyOffer(i) {
  const card = document.querySelector(`.card[data-arg="${i}"]`), from = card?.getBoundingClientRect(), html = card?.innerHTML;
  const offer = state.shop.offers[i];
  if (!offer || offer.sold) return;
  const twin = offer.kind === 'unit' && owned(state, offer.type);
  if (!dispatch({ type: 'buy', i })) { ui.deny(boardBlock(state, offer) ? '.slots' : '.purse'); return; }
  sound.play(twin ? 'star' : 'buy');
  if (twin) buzz('star');
  view.offer = -1;
  showShop(false);
  if (from && !calm.matches) ui.flyToSlot(from, html, offer.kind === 'item' ? -1 : state.units.indexOf(owned(state, offer.type)));
}

/** Lays a sheet over the game; the game stands still under it. */
function open(name) { sheet = name; paused = true; stick.clear(); }
function openMenu() { open('menu'); ui.menu(state, sound.muted, state.phase === 'wave', guide.on); }
/** Takes the sheet away: back to the game, or to the title. */
function closeSheet() {
  sheet = ''; paused = false; lastFrame = performance.now();
  if (mode === 'title') showTitle(); else ui.clear();
}

function act(name, arg) {
  if (view.inShop && !sheet && note && !note.until && time - note.since > CONFIG.tips.hold) { read(); note = null; } // a line of the shop stays until a tap
  switch (name) {
    case 'new': if (!coreOpen(meta, pick.core)) break; saver.clear(); startGame(null); break;
    // Title: core and danger of the next run.
    case 'core': pick.core = arg; pick.danger = Math.min(pick.danger, coreOpen(meta, arg) ? dangerOpen(meta, arg) : 0); showTitle(); break;
    case 'danger':
      if (arg <= dangerOpen(meta, pick.core) && coreOpen(meta, pick.core)) { pick.danger = arg; showTitle(); }
      else ui.rule(TEXT.dangerLocked(arg - 1)); // a locked level says what opens it
      break;
    case 'endless': if (dispatch({ type: 'endless' })) { sheet = ''; enterShop(); } break;
    case 'resume': startGame(saver.load()); break;
    case 'quit': toTitle(); break;
    case 'reload': location.reload(); break;
    // Before a run is lost, the game asks.
    case 'ask': how.from = sheet; open('ask'); ui.ask(arg); break;
    case 'no': if (how.from === 'menu') openMenu(); else closeSheet(); break;
    case 'yes':
      if (arg === 'intro') { meta.guided = false; saver.saveMeta(meta); }
      saver.clear(); startGame(null);
      break;
    case 'menu':
      if (sheet === 'menu') closeSheet();
      else if (mode === 'game' && !sheet && (state.phase === 'wave' || view.inShop)) openMenu();
      break;
    // "So spielst du": from the title or the menu; the game stands still under it.
    case 'manual': how.from = sheet; how.lookup = false; how.page = 0; open('manual'); ui.manual(how); break;
    case 'how':
      if (arg === 'close') { if (how.from === 'menu') openMenu(); else closeSheet(); break; }
      how.lookup = arg === 'lookup'; ui.manual(how);
      break;
    case 'page': how.page = Math.max(0, Math.min(TEXT.cards.length - 1, arg)); ui.manual(how); break;
    case 'tab': how.tab = arg; ui.manual(how); break;
    case 'sound':
      sound.unlock(); sound.setMuted(!sound.muted);
      if (sheet === 'menu') openMenu(); else if (mode === 'title') showTitle();
      break;
    case 'ok': okGoal = true; break; // the goal of the guided run is read
    // What the next wave brings: every enemy kind with its name and one sentence.
    case 'foes': how.from = sheet; open('foes'); ui.foes(state); break;
    case 'skip': // the guided run: its sentences stop, the run goes on
      if (sheet === 'menu') closeSheet();
      guide.finish(); guided();
      if (held) { held = false; ui.banner(state); }
      if (view.inShop) showShop(false);
      break;
    // A tap on a card chooses it (its button and the values answer); the button on it buys.
    case 'offer': view.offer = view.offer === arg ? -1 : arg; view.selected = null; showShop(false); break;
    case 'buy': buyOffer(arg); break;
    case 'select': view.selected = view.selected === arg ? null : arg; view.offer = -1; showShop(false); break;
    case 'sell': if (dispatch({ type: 'sell', id: arg })) { view.selected = null; showShop(false); } break;
    case 'reroll': { // two quick taps are one wish
      const now = performance.now();
      if (now - lastRoll < 350) break;
      lastRoll = now;
      if (dispatch({ type: 'reroll' })) { view.offer = -1; tip('reroll'); showShop(true); } else ui.deny('.purse');
      break;
    }
    case 'start':
      if (state.phase !== 'shop' || !view.inShop) break;
      if (view.needBuy) { guide.bold = true; ui.deny('.cards'); break; } // guided run: the reason stands on the plate
      startWave();
      break;
  }
}

function phaseChanged() {
  stick.clear();
  if (mode === 'title') { beginWave(state); return; }
  note = null; tips.length = 0;
  if (meta.inWave) { meta.inWave = 0; saver.saveMeta(meta); } // the wave is over: nothing begins anew
  if (state.phase === 'shop') { // a breath: the light flies home before the shop opens; a fallen boss gets its moment
    const beaten = state.last && state.last.down > 0 ? state.last.boss : '';
    setMode('end'); clearTimeout(endTimer);
    if (beaten) ui.banner(state, beaten);
    endTimer = setTimeout(enterShop, beaten ? CONFIG.finale.boss * 1000 : 420);
    return;
  }
  // The run is over (or won). A won run stays saved – it may go on.
  if (guide.on) guide.finish();
  guided();
  const result = finishRun(meta, state), adv = advise(state);
  saver.saveMeta(meta);
  if (state.phase === 'won') saver.save(state); else saver.clear();
  sheet = 'end';
  setMode('end');
  // A short scene (CONFIG.finale) before the end sheet; a tap skips it.
  const won = state.phase === 'won';
  if (won) sound.play('won');
  fx.finale = 0; fx.finaleWon = won; fx.finaleOn = true;
  endShow = () => { clearTimeout(endTimer); endShow = null; fx.finale = Math.max(fx.finale, 1.4); ui.end(state, result, adv); };
  endTimer = setTimeout(endShow, CONFIG.finale[won ? 'won' : 'lost'] * 1000);
}

const pull = { type: 'move', x: 0, y: 0 }; // reused: nothing is allocated per tick
function update() {
  if (state.phase !== 'wave' || fx.freeze > 0) return;
  if (mode === 'game') {
    if (guide.hold()) return; // the guided first wave waits for the finger
    pull.x = stick.vx; pull.y = stick.vy;
  } else { pull.x = Math.cos(time * 0.9) * 0.55; pull.y = Math.sin(time * 1.35) * 0.55; }
  applyAction(state, pull);
  step(state);
  if (state.phase === 'wave') {
    const b = bossAhead(state, WARN_TICKS); // one second of warning before a boss
    if (b >= 0 && b !== warned) { warned = b; on('bossWarn', state.rt.me.x, state.rt.me.y, 0, 0); }
    const left = secondsLeft(state);
    if (left <= CONFIG.feel.tick && left > 0 && left !== ticked) { ticked = left; on('tick', state.rt.me.x, 0, 0, 0); }
    fx.tick(state);
  } else phaseChanged();
}

const loop = createLoop({
  tickRate: CONFIG.tickRate,
  getSpeed: () => (paused ? 0 : 1),
  update,
  render(alpha) {
    const now = performance.now(), dt = Math.min(0.1, (now - lastFrame) / 1000), wave = state.phase === 'wave';
    const run = wave && !paused && !(mode === 'game' && guide.hold());
    lastFrame = now;
    // Slow frames in a running wave, many in a row: the canvas draws with fewer pixels from now on.
    if (run && dt * 1000 > CONFIG.render.slow) { if (++slowFrames >= CONFIG.render.frames) { slowFrames = 0; renderer.lower(); } } else slowFrames = 0;
    if (fx.freeze > 0) fx.freeze -= dt; // a boss falls: the picture holds its breath for 90 ms
    else if (!paused) { time += dt; fx.update(dt); }
    if (mode === 'game' && !paused && (wave || view.inShop)) says(dt);
    view.guide.mark = mode === 'game' ? guide.mark() || (note && !guide.on && note.mark) || '' : ''; view.guide.t = guide.t; view.guide.bold = guide.bold; view.calm = calm.matches;
    renderer.render(state, fx, run ? alpha : 1, time, view);
    if (mode === 'game') ui.frame(state, fx);
    ui.tick(time, calm.matches);
    // The ground swells with the wave.
    const D = CONFIG.sound.drone;
    sound.frame(run && mode === 'game' ? D.base + D.swell * Math.min(1, state.rt.waveTick / Math.max(1, state.rt.endTick)) : 0);
  },
});

function resize() { renderer.resize(); ui.resize(renderer.view.y + CONFIG.field.top * renderer.view.scale); } // the band of the numbers in window px
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// The finger: anywhere on the glass, a stick appears under it and pulls the core (engine/stick.js).
canvas.addEventListener('pointerdown', (e) => {
  if (endShow) { endShow(); return; } // a tap skips the end scene
  if (mode !== 'game' || paused || state.phase !== 'wave') return;
  okGoal = true; // a touch on the field is a yes to the goal of the guided run
  try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  stick.down(e.pointerId, e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', (e) => stick.move(e.pointerId, e.clientX, e.clientY));
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (e) => stick.up(e.pointerId));
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// The app goes to the background, a call comes in, the device is locked or turned upright: the sound stops and a
// running wave pauses (the save already holds the shop before it). Coming back, the game waits in the menu – the
// clock of the wave has not moved.
function away() {
  sound.suspend();
  stick.clear();
  if (mode === 'game' && state.phase === 'wave' && !sheet) openMenu();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
window.addEventListener('pagehide', away);
window.addEventListener('blur', away);
window.matchMedia('(orientation: portrait)').addEventListener('change', (e) => { if (e.matches) away(); });
// Audio may only start inside a touch (iOS): every touch makes sure it runs.
for (const type of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(type, () => sound.unlock(), { capture: true, passive: true });

// No unhandled errors (STANDARDS §2): pause and tell the player. The save stays; if the game breaks again before a
// wave was finished, the run is dropped (engine/save.js), so nobody is stuck here.
let failed = false;
function fail(err) {
  if (failed) return;
  failed = true; sheet = 'error'; paused = true;
  console.error(err);
  ui.error(saver.crashed());
}
window.addEventListener('error', (e) => fail(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => fail(e.reason));

resize();
toTitle();
loop.start();

/**
 * Hardening for the checks: a foreign font (wide, with other heights) and every type size at 110 %. No field may hang
 * on the metrics of one font – the real device has other ones than any test browser. Returns the way back.
 */
function harden() {
  const undo = [], tag = document.createElement('style');
  const walk = (rules) => { for (const r of rules) { if (r.cssRules) walk(r.cssRules); const v = r.style && r.style.fontSize; if (v && v.endsWith('px')) { undo.push([r.style, v]); r.style.fontSize = `${(parseFloat(v) * 1.1).toFixed(2)}px`; } } };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  tag.textContent = '* { font-family: "DejaVu Serif", "Bitstream Charter", Georgia, serif !important; }';
  document.head.appendChild(tag);
  return () => { for (const [style, v] of undo) style.fontSize = v; tag.remove(); };
}
// Hook for the smoke test and the scenes (scripts/smoke.mjs, scenes.mjs). Nothing on the screen leads here.
window.__game = { get state() { return state; }, act, fx, ui, meta, pick, view, how, sound, stick, guide, saver, renderer, showShop, away, harden, get paused() { return paused; }, get sheet() { return sheet; }, get time() { return time; } };
window.__smoke = () => {
  const fail = (text) => { throw new Error(text); };
  const $ = (sel) => document.querySelector(sel), $$ = (sel) => [...document.querySelectorAll(sel)];
  const touch = (type, x, y, id = 1) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, bubbles: true }));
  const words = (el) => el.textContent.split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
  const run = (ticks) => { for (let i = 0; i < ticks && state.phase === 'wave'; i++) update(); };
  const frame = (n = 1) => { for (let i = 0; i < n; i++) says(0.1); };
  const skip = () => { state.rt.waveTick = state.rt.endTick - 1; update(); clearTimeout(endTimer); enterShop(); };
  // Layout box in the window (offsets, so an entrance animation in flight does not count).
  const box = (el) => { let x = 0, y = 0; for (let o = el; o; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
  const range = document.createRange();
  const seen = (el) => el.offsetWidth > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.away');
  let mode = ''; // '' = as it is · 'hard: ' = with a foreign, wide font and 110 % text (no field may hang on the metrics of one font)
  /**
   * Release check of one screen: everything inside the window, type from 13 px, no text cut by its own field, nothing
   * sticks out of the box that lays it out, tap targets from 44 px and 8 px apart.
   */
  const check = (screen) => {
    const name = mode + screen, all = $$('#ui *').filter(seen), px = (v) => Math.round(v * 10) / 10;
    for (const el of all) {
      if (el.matches('.shop, .overlay, .layer, .hud, .banner, .banner *, .finger, .ghost, .ghost *')) continue;
      const b = box(el), cs = getComputedStyle(el), own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()), who = `<${el.className || el.tagName}>`;
      if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > innerWidth + 0.5 || b.y + b.h > innerHeight + 0.5) fail(`${name}: ${who} runs out of the window (${innerWidth} × ${innerHeight})`);
      if (own && parseFloat(cs.fontSize) < 13) fail(`${name}: "${el.textContent.trim().slice(0, 24)}" is set in ${cs.fontSize} (at least 13 px)`);
      if (own && cs.display !== 'inline') {
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect(), e = el.getBoundingClientRect();
        const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, wraps = r.height > line * 1.6; // one line may be taller than a tight field
        if (r.width > e.width + 1.5 || (wraps && r.height > e.height + 2.5)) fail(`${name}: "${el.textContent.trim().slice(0, 24)}" in ${who} is cut (text ${px(r.width)} × ${px(r.height)}, field ${px(e.width)} × ${px(e.height)})`);
      }
      // What a flex or grid box lays out stays inside it (layout boxes: an entrance animation in flight does not count).
      if (/flex|grid/.test(cs.display)) for (const k of el.children) {
        if (!seen(k) || /absolute|fixed/.test(getComputedStyle(k).position)) continue;
        const q = box(k), out = Math.max(b.x - q.x, b.y - q.y, q.x + q.w - b.x - b.w, q.y + q.h - b.y - b.h);
        if (out > 1) fail(`${name}: <${k.className || k.tagName}> sticks ${px(out)} px out of ${who} (${px(q.w)} × ${px(q.h)} in ${px(b.w)} × ${px(b.h)})`);
      }
    }
    const over = $('.overlay.dim'); // a sheet covers the game: only what lies on it can be tapped
    const taps = all.filter(el => el.matches('[data-act]') && !el.matches('.sold') && (!over || over.contains(el)));
    for (const el of taps) { const b = box(el); if (b.w < 43.5 || b.h < 43.5) fail(`${name}: tap target <${el.className}> is ${b.w} × ${b.h} (at least 44)`); }
    // No dead button: a finger on the middle of a tap target reaches it (nothing that takes taps lies over it).
    for (const el of taps) {
      const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!hit || !(el.contains(hit) || hit.contains(el) && hit.matches('[data-act]'))) fail(`${name}: a tap on <${el.className}> lands on <${hit ? hit.className || hit.tagName : 'nothing'}>`);
    }
    // The sentence of the guided shop never lies on what the wave brought or on the purse.
    { const c = $('.coach:not([hidden])'), g = $('.in-shop.guiding .got'); if (c && g && seen(g) && !over) { const a = c.getBoundingClientRect(), b = g.getBoundingClientRect(); if (a.right > b.left + 1 && a.left < b.right && a.bottom > b.top + 1 && a.top < b.bottom) fail(`${name}: the sentence lies on what the wave brought (it ends at ${px(a.right)}, that begins at ${px(b.left)})`); } }
    // The band of the numbers: they end inside it, and a line that is said in a running wave stands inside it, between
    // the clock and the light – the field below belongs to the game alone.
    if (!$('.hud').hidden) {
      const band = renderer.view.y + CONFIG.field.top * renderer.view.scale;
      for (const el of $$('.stat-life .bar, .stat-time .num b, .stat-light .num b').filter(seen)) { range.selectNodeContents(el); const r = el.matches('.bar') ? el.getBoundingClientRect() : range.getBoundingClientRect(); if (r.bottom > band + 1.5) fail(`${name}: <${el.parentElement.className}> ends at ${px(r.bottom)}, below the band of the numbers (${px(band)})`); }
      const line = $('.coach.band:not([hidden]) p');
      if (line) {
        const r = line.getBoundingClientRect(), a = $('.stat-time').getBoundingClientRect(), b = $('.stat-light').getBoundingClientRect();
        range.selectNodeContents(line.querySelector('span'));
        const t = range.getBoundingClientRect();
        if (r.bottom > band + 1.5 || r.left < a.right || r.right > b.left) fail(`${name}: the line of the wave leaves its room in the band (${px(r.left)}–${px(r.right)} × ${px(r.top)}–${px(r.bottom)}, band ${px(band)}, clock ends ${px(a.right)}, light begins ${px(b.left)})`);
        if (t.height > r.height + 1.5 || t.width > r.width + 1.5) fail(`${name}: "${line.textContent.slice(0, 24)}" does not fit the band (text ${px(t.width)} × ${px(t.height)}, room ${px(r.width)} × ${px(r.height)})`);
      }
    }
    for (const a of taps) for (const c of taps) {
      if (a === c || a.contains(c) || c.contains(a)) continue;
      const p = box(a), q = box(c), gx = Math.max(q.x - (p.x + p.w), p.x - (q.x + q.w)), gy = Math.max(q.y - (p.y + p.h), p.y - (q.y + q.h));
      if (Math.max(gx, gy) < 7.5) fail(`${name}: <${a.className}> and <${c.className}> are closer than 8 px`);
    }
  };
  // The same run in every window: the dice of the smoke test are loaded.
  let dice = 20261226;
  Math.random = () => (dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pass = () => {
  // Start from nothing, whatever was tapped before: no save, no progress.
  saver.clear(); Object.assign(meta, newMeta()); pick.core = 'prisma'; pick.danger = 0;
  for (const g of $$('.ghost')) g.remove(); // cards in flight from the pass before
  toTitle();
  // The first title: one button to play, the way into "So spielst du", the sound switch – no cores yet.
  if ($('.core') || !$('[data-act="new"]') || !$('[data-act="manual"]') || !$('[data-act="sound"]')) fail('The first title must show "Spielen", "So spielst du" and the sound switch, nothing else');
  check('title');
  // "So spielst du": five cards with a picture, then the lookup with every unit, item, enemy, value and sign.
  $('[data-act="manual"]').click();
  for (let i = 0; i < TEXT.cards.length; i++) {
    if (!$('.manual .pic canvas') || !$('.manual h3')) fail('A card of "So spielst du" needs a picture and a title');
    check(`manual card ${i + 1}`);
    $('.manual footer .btn.main').click();
  }
  for (const tab of Object.keys(TEXT.tabs)) {
    $(`[data-act="tab"][data-tab="${tab}"]`).click();
    check(`lookup ${tab}`);
    for (const el of $$('.entry')) { const b = box(el), l = box(el.parentElement); if (b.y + b.h > l.y + l.h + 1) fail(`lookup ${tab}: an entry does not fit`); }
  }
  const entries = (tab) => { $(`[data-act="tab"][data-tab="${tab}"]`).click(); return $$('.entry').length; };
  if (entries('units') !== Object.keys(CONFIG.units).length || entries('items') !== Object.keys(CONFIG.items).length || entries('enemies') !== Object.keys(CONFIG.enemies).length - 1) fail('The lookup must list every unit, item and enemy');
  $('.manual .x').click();
  if (sheet || !$('[data-act="new"]')) fail('Closing "So spielst du" must lead back to the title');
  // The first run is the guided one: it starts on the field, the wave waits for the finger and says so.
  $('[data-act="new"]').click();
  if (state.phase !== 'wave' || state.wave !== 1 || !state.intro) fail('The first run must start on the field as the guided run');
  frame(); run(30);
  if (state.rt.waveTick !== 0 || $('.coach').hidden) fail('The first wave must wait for the finger and say so');
  check('guided wave');
  // The goal stands until the player says yes – however long that takes.
  frame(120);
  if (guide.id() !== 'goal' || !$('.coach.big .ok') || $('.coach .ok').hidden) fail(`The goal must stay until it is confirmed (the guide stands at "${guide.id()}")`);
  check('goal, waiting');
  // Then the unit: it is yours and fights alone – said and shown before it flies. Then the steering.
  $('.coach .ok').click(); frame();
  if (guide.id() !== 'mate' || !$('.coach p').textContent.includes(TEXT.units[state.units[0].type].name) || $('.coach .ok').hidden || $('.coach [data-act="skip"]')) fail(`After the goal the guide must show the own unit (it stands at "${guide.id()}")`);
  check('own unit');
  frame(5);
  if (guide.id() !== 'mate') fail('One yes must not answer two steps');
  touch('pointerdown', 400, 400); touch('pointerup', 400, 400); frame(); // a touch on the field is a yes, too
  if (guide.id() !== 'move') fail(`After the unit the guide must show the steering (it stands at "${guide.id()}")`);
  check('steering');
  frame(90);
  if (!guide.bold || !$('.coach.bold')) fail('After 8 seconds without the drag the step must show itself again, bolder');
  // Pull right anywhere: the core runs at once; a second finger changes nothing; let go: it stands.
  const me = state.rt.me, x0 = me.x;
  touch('pointerdown', 200, 300); touch('pointermove', 260, 300);
  frame(); run(6);
  if (me.x - x0 < 15) fail(`The core does not follow at once (${(me.x - x0).toFixed(1)} px after 6 ticks)`);
  touch('pointerdown', 600, 300, 2); touch('pointermove', 550, 200, 2); touch('pointerup', 550, 200, 2);
  if (!(stick.vx > 0.9) || Math.abs(stick.vy) > 0.01) fail('A second finger must not change the course');
  if (guide.id() !== 'stop') fail(`While the finger pulls the guide must say how to stop (it stands at "${guide.id()}")`);
  if (!$('.coach.band') || !$('.coach .ok').hidden) fail('In a running wave the line must stand in the band of the numbers, without buttons');
  check('line in the band');
  touch('pointerup', 260, 300);
  run(8);
  if (Math.abs(me.vx) > 2) fail('The core must stand when the finger lets go');
  // The first sign of an arrival comes only after the finger is learnt – and is explained while it stands there.
  if (state.rt.marks.some(m => m.alive) || state.rt.alive) fail('The first enemy of the guided run must wait until the finger is learnt');
  frame(50);
  for (let i = 0; i < 600 && !state.rt.marks.some(m => m.alive); i++) update();
  if (state.rt.waveTick < CONFIG.guide.ease.wait * CONFIG.tickRate) fail('The first enemy of the guided run came too early');
  frame();
  if (!state.rt.marks.some(m => m.alive) || guide.id() !== 'cross') fail(`The first cross must be explained while it stands on the field (the guide stands at "${guide.id()}")`);
  check('first cross');
  // The sentence stands exactly as long as the cross: long enough to read, and gone when the enemies stand there.
  { const from = state.rt.waveTick; for (let i = 0; i < 600 && state.rt.marks.some(m => m.alive); i++) { update(); if (i % 6 === 0) frame(); } if (state.rt.waveTick - from < 3 * CONFIG.tickRate) fail('The first cross must stand long enough to be read about'); }
  frame();
  if (guide.id() === 'cross') fail('The sentence about the cross must go when no cross stands there any more');
  // The first kill is the moment for "your unit fights by itself".
  frame(6); state.stats.kills = 1; frame(); state.stats.kills = 0;
  if (guide.id() !== 'unit' || !$('.coach p').textContent.includes(TEXT.units[state.units[0].type].name)) fail(`At the first kill the guide must name the unit that fights (it stands at "${guide.id()}")`);
  // The numbers of the HUD stay readable: the core cannot run under them, however hard the finger pulls up.
  touch('pointerdown', 300, 300); touch('pointermove', 300, 200);
  for (let i = 0; i < 400 && state.phase === 'wave'; i++) { state.rt.spawns.length = state.rt.spawnAt; update(); }
  touch('pointerup', 300, 200);
  const coreTop = renderer.view.y + (me.y - CONFIG.core.r) * renderer.view.scale, coreX = renderer.view.x + me.x * renderer.view.scale;
  for (const el of $$('.hud .stat')) { const r = el.getBoundingClientRect(); if (coreX > r.left - 20 && coreX < r.right + 20 && r.bottom > coreTop + 1) fail(`The core runs under <${el.className}> (its top ${coreTop.toFixed(0)}, the numbers end at ${r.bottom.toFixed(0)})`); }
  if (getComputedStyle($('.hud')).opacity !== '1') fail('The HUD must stay fully visible when the core is at the top');
  // The menu: the game stands still; everything a player needs is in it; a new run asks first.
  $('.menu-btn').click();
  const tick0 = state.rt.waveTick;
  if (!paused || sheet !== 'menu') fail('The menu must pause the wave');
  for (const a of ['menu', 'manual', 'sound', 'ask', 'quit', 'skip']) if (!$(`.menu-sheet [data-act="${a}"]`)) fail(`The menu lacks "${a}"`);
  if (!$('.menu-sheet .grid .label').textContent.includes(TEXT.ends)) fail('The menu must say which buttons end the run');
  if (!$('.menu-sheet .version').textContent.includes(CONFIG.version)) fail('The menu must show the version');
  check('menu');
  // No line of the guide (or any other) lies on top of a sheet.
  if ($('.coach').hidden || getComputedStyle($('.coach')).visibility !== 'hidden') fail('A line on the plate must step back while the menu is open');
  const wasMuted = sound.muted;
  $('.menu-sheet [data-act="sound"]').click();
  if (sound.muted === wasMuted) fail('The sound switch in the menu must switch the sound');
  $('.menu-sheet [data-act="sound"]').click();
  $('.menu-sheet [data-tab="restart"]').click();
  if (sheet !== 'ask' || state.rt.waveTick !== tick0) fail('"Neu starten" must ask first');
  check('question');
  $('[data-act="no"]').click();
  if (sheet !== 'menu') fail('"back" must lead back to the menu');
  $('.menu-sheet [data-act="manual"]').click();
  if (getComputedStyle($('.coach')).visibility !== 'hidden') fail('A line on the plate must step back while "So spielst du" is open');
  $('.manual .x').click();
  if (sheet !== 'menu') fail('"So spielst du" must lead back to the menu');
  $('.menu-sheet [data-act="menu"]').click();
  if (paused || sheet) fail('"Weiter" must go on');
  // The app goes to the background: the wave pauses, the sound stops, and the clock of the wave has not moved after it.
  away();
  if (!paused || sheet !== 'menu') fail('Going to the background must pause the wave');
  act('menu');
  if (state.rt.waveTick !== tick0) fail('The clock of the wave moved while the game was away');
  // The first shop of the guided run: a card first, then the wave.
  skip();
  state.light = Math.max(state.light, 40); showShop(false);
  frame();
  if (state.phase !== 'shop' || $$('.card').length !== 4 || $$('.value').length !== 6 || $$('.slot').length !== 6) fail(`${mode}The shop must show four cards, six slots, six values (${state.phase}, ${$$('.card').length} cards, ${$$('.value').length} values, ${$$('.slot').length} slots)`);
  check('first shop');
  if (guide.id() !== 'pick' || $('.finger').hidden) fail('The guide must point at a card');
  $('.go-btn').click();
  if (state.phase !== 'shop' || !$('.go-btn.off')) fail('Guided run: the wave must wait for the first buy');
  $('.card[data-arg="0"]').click(); frame();
  if (guide.id() !== 'buy' || !$('.slot.aim')) fail('A chosen unit must show its place on the board, and the guide must point at "Kaufen"');
  $('.card.sel .buy').click(); frame();
  if (state.units.length !== 2 || guide.id() !== 'star' || !$('.shop.mark-star') || $('.go-btn.off')) fail(`After the buy of a unit the guide must say what its star means (it stands at "${guide.id()}")`);
  check('first shop, the star');
  frame(70);
  if (guide.id() !== 'go' || $('.finger').hidden) fail('Then the guide must point at the next wave');
  $('.go-btn').click(); frame();
  if (state.phase !== 'wave' || state.wave !== 2) fail('The second wave did not start');
  // The way out of the guided run is in the menu (never beside "Weiter", where a slip would cost the whole guide).
  $('.menu-btn').click(); $('.menu-sheet [data-act="skip"]').click();
  if (!meta.guided || guide.on || sheet || paused) fail('Skipping in the menu must end the guide for good and go on with the wave');
  // What a unit did in the last wave stands at its place: the number of the sim, the strongest bar is full.
  run(5);
  for (const e of state.rt.enemies) e.alive = false;
  state.rt.alive = 0; state.units[0].dealt = 123.4; state.units[1].dealt = 61.7;
  // The shop: everything fits; at most 40 words; one tap chooses, the button on the card buys.
  skip();
  const did = $$('.slot.full').map(el => [el.querySelector('.dealt')?.textContent, el.querySelector('.share')?.style.transform]);
  if (did[0][0] !== '123' || did[1][0] !== '62' || did[0][1] !== 'scaleX(1)' || did[1][1] !== 'scaleX(0.5)') fail(`The places must show the damage of the last wave (${JSON.stringify(did)})`);
  // Lines that are said once: they take the plate one after the other, stay through the first taps and never lie on a sheet.
  frame();
  if ($('.coach').hidden || !$('.coach p').textContent.includes(TEXT.tips.dealt) || meta.seen.dealt) fail('The first shop after the guide must say the line about the numbers at the units (and it counts as said only when it has stood its time)');
  check('shop with a line');
  // A line that was cut off before it could be read comes again; one that stood its time does not.
  enterShop(); frame();
  if (!$('.coach p').textContent.includes(TEXT.tips.dealt)) fail('A line that was cut off must come again');
  time += CONFIG.tips.hold + 1; act('offer', -1); frame();
  if (!meta.seen.dealt) fail('A line that stood its time and was tapped away counts as said');
  $('.next').click();
  if (!$('.next.btn')) fail('The way to the enemies of the next wave must look like a button');
  if (sheet !== 'foes' || $$('.foes .entry').length !== Object.keys(waveDef(state.wave, state.danger).mix).length || !$('.foes .entry b').textContent) fail('A tap on the signs of the next wave must name every enemy kind of it');
  if (getComputedStyle($('.coach')).visibility !== 'hidden') fail('A line on the plate must step back while a sheet is open');
  check('next wave');
  $('.foes [data-act="no"]').click();
  if (sheet) fail('"back" must close the list of the next wave');
  $('.next').click(); $('.overlay.dim').click();
  if (sheet) fail('A tap beside the list of the next wave must close it, too');
  // The menu opens from the shop, too: a real tap on its sign reaches it.
  { const r = $('.menu-btn').getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || !hit.closest('.menu-btn')) fail('In the shop a tap on the menu sign must reach it'); }
  $('.menu-btn').click();
  if (sheet !== 'menu' || !paused || $('.menu-sheet [data-act="skip"]')) fail('The menu must open in the shop (without the way out of a guide that is over)');
  check('menu in the shop');
  $('.menu-sheet [data-act="menu"]').click();
  // The start unit was free: its place says so instead of "+0".
  act('select', state.units[0].id);
  if (!$('.unit-info .sell') || $('.unit-info .sell .num') || !$('.unit-info').textContent.includes(TEXT.starter)) fail('The start unit must say that selling pays nothing');
  check('shop with the start unit chosen');
  act('select', state.units[0].id);
  // The app was closed in the middle of a wave: back in the shop, a line says that the wave begins anew.
  meta.inWave = state.wave; tips.length = 0; note = null; enterShop(); frame();
  if (!$('.coach p').textContent.includes(TEXT.tips.again(state.wave))) fail('Coming back into a wave that was running must say that it begins anew');
  tips.length = 0; note = null; frame();
  const shop = $('.shop');
  check('shop');
  if (words(shop) > 40) fail(`The shop has ${words(shop)} words (at most 40)`);
  state.light = 99; showShop(false);
  const at = state.shop.offers.findIndex(o => o.kind === 'item'), uAt = state.shop.offers.findIndex(o => o.kind === 'unit' && !o.sold);
  $(`.card[data-arg="${at}"]`).click();
  if (state.items.length || !$('.value.better')) fail('Choosing an item must show before → after in the values and buy nothing');
  check('shop with an item chosen');
  const before = state.light, price = state.shop.offers[at].price;
  $('.card.sel .buy').click();
  if (state.items.length !== 1 || state.light !== before - price) fail('The button on the card did not buy the item for its price');
  $(`.card[data-arg="${uAt}"]`).click(); $('.card.sel .buy').click();
  // A card the player cannot pay says how much is missing; the tap answers at the purse.
  state.light = 0; showShop(false);
  const open = state.shop.offers.findIndex(o => !o.sold);
  $(`.card[data-arg="${open}"]`).click();
  if (!$('.card.sel .buy.off') || !$('.card.sel .buy').textContent.includes(String(state.shop.offers[open].price))) fail('A card that is too dear must say how much light is missing');
  check('shop without light');
  $('.card.sel .buy').click();
  if (!$('.purse.deny')) fail('A buy without light must let the purse answer');
  // An own unit: what it is and what selling pays.
  state.light = 99; act('select', state.units[0].id);
  if (!$('.unit-info .sell')) fail('A chosen unit must offer "Verkaufen" with its price');
  check('shop with a unit chosen');
  act('select', state.units[0].id);
  // No card cuts its content: every unit (new and ★★★★) and every item; the words of any shop stay under 44.
  const kept = state.shop.offers, squad = state.units, had = state.items;
  state.items = ['rush', 'rush', 'spring', 'spring', 'lens', 'lens', 'sprint', 'boots', 'boots', 'giant', 'giant', 'plate', 'plate', 'force', 'force', 'force']; recalc(state); // wide numbers in the list
  const all = [...Object.keys(CONFIG.units).map(type => ({ kind: 'unit', type })), ...Object.keys(CONFIG.items).map(type => ({ kind: 'item', type }))];
  for (const tier of [0, 3]) for (let i = 0; i < all.length; i += 4) {
    if (tier) state.units = Object.keys(CONFIG.units).slice(0, 6).map((type, k) => ({ ...squad[0], id: 900 + k, type, tier }));
    state.shop.offers = Array.from({ length: 4 }, (_, k) => ({ ...all[(i + k) % all.length], price: 188, sold: false }));
    state.light = i % 8 ? 99 : 9999; view.offer = i % 3; showShop(false);
    if (words(shop) > 44) fail(`The shop has ${words(shop)} words with ${state.shop.offers.map(o => o.type)}`);
    check(`shop ${tier ? '★★★★' : 'new'} ${i}`);
  }
  // A full board: a new unit says why, a tap on its button changes nothing.
  state.shop.offers = [{ kind: 'unit', type: Object.keys(CONFIG.units)[7], price: 1, sold: false }];
  view.offer = 0; showShop(false);
  if (!$('.card.blocked .warn')) fail('A new unit on a full board does not say why it cannot be bought');
  act('buy', 0);
  if (state.units.length !== 6 || !$('.slots.deny')) fail('A blocked card must change nothing and let the slots answer');
  state.units = squad; state.shop.offers = kept; state.items = had; recalc(state); view.offer = -1; state.light = 99; showShop(false);
  // The end of a lost run: the wave, why, one sentence of advice, and one tap to play again.
  act('start');
  state.last.by.runner = 31; state.core.hp = 0; run(1); endShow?.();
  if (state.phase !== 'lost' || !$('.sheet .why b') || !$('.sheet [data-act="new"]')) fail('A lost run must say why and offer one tap to play again');
  check('end');
  ui.error(false); check('error'); ui.error(true); check('error, run dropped');
  // After three runs the title opens: six cores, six danger levels; a run in the save asks before it is replaced.
  meta.runs = 3;
  act('quit');
  if ($$('.core').length !== 6 || $$('.lvl').length !== 6) fail('The title does not show six cores and six danger levels');
  check('title with cores');
  act('core', 'glut'); check('title with a locked core'); act('core', 'prisma');
  act('new'); skip(); act('quit');
  if (!$('[data-act="resume"]') || !$('[data-act="ask"][data-tab="newRun"]')) fail('With a saved run the title must offer "Weiter" and ask before a new run');
  check('title with a saved run');
  saver.clear(); pick.core = 'prisma'; pick.danger = 0;
  act('quit'); act('new');
  run(200);
  if (!state.rt.alive && !state.stats.kills) fail('No enemies after three seconds');
  check('wave');
  // A line about the start of a wave is not said in its middle: it waits for the next wave.
  tips.length = 0; note = null; delete meta.seen.refill; tips.push('refill'); state.rt.waveTick = (CONFIG.tips.start + 2) * CONFIG.tickRate; frame();
  if (note || meta.seen.refill) fail('"Jede Welle beginnt mit vollem Leben" must not be said in the middle of a wave');
  };
  pass();
  // Once more with a foreign font and larger type: the real device has other metrics than this browser.
  const soften = harden();
  mode = 'hard: ';
  try { pass(); } finally { soften(); }
};

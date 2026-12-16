// The one toast under the top bars (moved from ui.js, Code-Atlas: ui.js had reached 1500 lines).
import { CONFIG } from './config.js';
import { toastFitsAbove } from './dodge.js';
import { createMsgQueue, offerMsg, pumpMsg, holdMsg, clearMsgs, dropMsgs, replaceMsg, yieldMsg } from './msgqueue.js';
import { el } from './dom.js';

/** POLISH (QA 07.12., Rang-Meldung „+10“ | „% damage“): a number and its unit (%, ♥, s) never break apart. */
export const keepUnits = (text) => String(text).replace(/(\d) (%|♥|s\b)/g, '$1 $2');

/**
 * UX U6 „Eine Meldung zur Zeit“ (CEO/Gesellschafter 03.12.): one toast on one place – under the goal bar (and under the
 * boss bar), where the tip and the wave banner stand. The queue (src/msgqueue.js) decides what shows: a reply to the
 * player's tap at once, information (soft) one after the other. While a toast shows, the tip waits.
 * hud: the HUD nodes the toast stands under or waits for; modal() returns the window host (built later in ui.js).
 */
export function createToasts(root, hud, modal) {
  const { goalBtn, bossBar, bossCard, reportChip, unlockCard, banner, hint } = hud;
  const toast = el('div', { class: 'toast' });
  const msgs = createMsgQueue();
  const nowS = () => performance.now() / 1000;
  let windowHeld = false; // a window took the toast's room: the queue waits until it is closed
  /** U6: information waits while a card stands in the place (stage card, wave banner, boss card) or a window has no room. */
  function toastBlocked() {
    return windowHeld || !unlockCard.classList.contains('hidden') || banner.classList.contains('show') || !bossCard.classList.contains('hidden');
  }
  /** U6: the toast's place is one gap under the lowest bar at the top (goal bar, boss bar, boss card). */
  function placeToast() {
    if (!toast.classList.contains('show') || toast.classList.contains('top')) { toast.style.top = ''; return; }
    const top = root.getBoundingClientRect().top;
    let y = 0;
    for (const node of [goalBtn, bossBar, bossCard]) {
      if (node.classList.contains('hidden')) continue;
      const r = node.getBoundingClientRect();
      if (r.height) y = Math.max(y, r.bottom - top);
    }
    // QA 15.12. (Gletscher W3): a long report chip („Welle 2 geschafft · ⌂ 2 · nächstes in …“) reaches under the
    // toast – the toast then stands below the chip, never on its text.
    if (!reportChip.classList.contains('hidden')) {
      const c = reportChip.getBoundingClientRect();
      const m = toast.getBoundingClientRect();
      if (c.height && c.right > m.left && c.left < m.right) y = Math.max(y, c.bottom - top);
    }
    toast.style.top = `${Math.round(y + CONFIG.toast.below)}px`;
  }
  /** soft: information (the game tells it by itself) – it waits for its turn. Else a reply to a tap: it shows at once. */
  // tag: the phase the message holds in ('build') – dropToasts(tag) removes it when that phase ends (QA 07.12.).
  function showToast(text, ms = 2000, bad = false, soft = false, tag = null) {
    if (offerMsg(msgs, { text, ms, bad, info: soft, tag }, nowS(), toastBlocked(), CONFIG.toast.queue) === 'show') renderToast();
  }
  /** Shows the queue's current toast (or nothing). */
  function renderToast() {
    const m = msgs.cur;
    if (!m) { toast.classList.remove('show'); hint.classList.remove('yield'); return; }
    toast.textContent = keepUnits(m.text);
    toast.classList.toggle('bad', !!m.bad);
    const inWindow = !modal().classList.contains('hidden');
    toast.classList.toggle('top', inWindow);
    if (inWindow && !toastRoom()) { holdToast(); return; }
    if (!m.info) banner.classList.remove('show'); // a reply takes the place of the wave banner
    toast.classList.add('show');
    hint.classList.add('yield');
    placeToast();
  }
  /** Every frame (main.js): ends a toast after its time and starts the next waiting one. */
  function tickToasts() {
    if (pumpMsg(msgs, nowS(), toastBlocked())) renderToast();
    else if (msgs.cur) placeToast(); // the boss bar came or went
  }
  /** Free band above the open window for the toast (CONFIG.toast.window). */
  function toastRoom() {
    const panel = modal().firstElementChild?.getBoundingClientRect();
    const W = CONFIG.toast.window;
    return !panel || toastFitsAbove(toast.offsetHeight, panel.top - root.getBoundingClientRect().top, W.top, W.gap);
  }
  /** The window covers the toast's place: it waits (with its time left) and comes when the window closes. */
  function holdToast() {
    holdMsg(msgs, nowS());
    windowHeld = true;
    toast.classList.remove('show');
    hint.classList.remove('yield');
  }
  /** QA 2026-12-01: a toast above the window waits when the window grew into its place. */
  function fitToast() {
    if (toast.classList.contains('show') && toast.classList.contains('top') && !toastRoom()) holdToast();
  }
  /** Ends the toasts of the match at once, also the waiting ones. */
  function dropToast() {
    clearMsgs(msgs);
    windowHeld = false;
    renderToast();
  }
  /** QA 07.12. (Salzküste W10): text replaces every toast with the same tag at once (msgqueue.js replaceMsg). */
  function replaceToast(text, ms, bad, tag) {
    replaceMsg(msgs, { text, ms, bad, tag }, nowS(), CONFIG.toast.queue);
    renderToast();
  }
  /** QA 07.12.: the phase `tag` ended – its messages leave the queue and the screen (msgqueue.js dropMsgs). */
  function dropToasts(tag) {
    if (dropMsgs(msgs, tag)) { pumpMsg(msgs, nowS(), toastBlocked()); renderToast(); }
  }
  /** The window closed: a held toast comes back. */
  function releaseToast() {
    toast.classList.remove('top');
    windowHeld = false;
    tickToasts();
  }
  /** POLISH 2 (Messingküste W1: the start toast lay on „Welle 1“): the wave banner takes the place, the toast waits. */
  function yieldToBanner() {
    if (yieldMsg(msgs, nowS(), CONFIG.toast.queue.rest)) renderToast();
  }
  return { toast, showToast, renderToast, tickToasts, holdToast, fitToast, dropToast, replaceToast, dropToasts, releaseToast, yieldToBanner };
}

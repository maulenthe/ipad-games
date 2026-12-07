// UX U6 „Eine Meldung zur Zeit“ (CEO/Gesellschafter 03.12., POLISH): one toast at a time, one place.
// Pure logic, no DOM (ui.js shows what it returns). Two kinds of message:
//  - reply: the answer to the player's own tap („Gebaut“, „Zu wenig Gold“). It shows at once and ends the
//    toast on screen. An info toast with time left goes back to the front of the queue.
//  - info: the game tells something by itself (rank, challenge, delivery, ice break). It waits in the queue
//    while another toast shows or while the place is blocked (stage card, wave banner, boss card).
// A text that already shows or waits is not added twice. The queue keeps the newest `max` info messages.

/** A new, empty queue. */
export function createMsgQueue() {
  return { cur: null, wait: [] };
}

/** Time (s) the current toast still shows at `now` (0 = none). */
export function restOf(q, now) {
  return q.cur ? Math.max(0, q.cur.until - now) : 0;
}

/**
 * Offers a message at time `now` (s). msg = { text, ms, info, ... } (other fields pass through).
 * blocked: the place is taken by a card (info waits). opts = { max, rest } from CONFIG.toast.queue.
 * Returns 'show' (ui shows q.cur now), 'wait' (queued) or 'drop' (a duplicate).
 */
export function offerMsg(q, msg, now, blocked, opts) {
  if (q.cur && now >= q.cur.until) q.cur = null;
  if (q.cur?.text === msg.text || q.wait.some((m) => m.text === msg.text)) {
    if (!msg.info && q.cur?.text === msg.text) q.cur.until = Math.max(q.cur.until, now + msg.ms / 1000); // the same tap again: it stays
    return 'drop';
  }
  if (!msg.info) {
    const left = restOf(q, now);
    if (q.cur?.info && left >= opts.rest) q.wait.unshift({ ...q.cur, ms: left * 1000 });
    q.cur = { ...msg, until: now + msg.ms / 1000 };
    trim(q, opts.max);
    return 'show';
  }
  if (q.cur || blocked) {
    q.wait.push(msg);
    trim(q, opts.max);
    return 'wait';
  }
  q.cur = { ...msg, until: now + msg.ms / 1000 };
  return 'show';
}

/**
 * Called every frame. Ends a toast whose time is over and starts the next waiting one when the place is free.
 * Returns 'show' (a new toast: q.cur), 'hide' (the toast ended, nothing follows) or null (no change).
 */
export function pumpMsg(q, now, blocked) {
  let ended = false;
  if (q.cur && now >= q.cur.until) { q.cur = null; ended = true; }
  if (!q.cur && !blocked && q.wait.length) {
    const m = q.wait.shift();
    q.cur = { ...m, until: now + m.ms / 1000 };
    return 'show';
  }
  return ended ? 'hide' : null;
}

/** A window covers the toast: the current one goes back to the front of the queue with its time left. */
export function holdMsg(q, now) {
  const left = restOf(q, now);
  if (q.cur && left > 0) q.wait.unshift({ ...q.cur, ms: left * 1000 });
  q.cur = null;
}

/**
 * QA 07.12. (Kohlental W1, „veraltete Tempo-Meldung“): a message that holds only in one phase carries `tag` ('build').
 * When that phase ends, it leaves the queue and the screen – it never comes back with its time left.
 * Returns true when the current toast was dropped (ui shows the next one or nothing).
 */
export function dropMsgs(q, tag) {
  for (let i = q.wait.length - 1; i >= 0; i--) if (q.wait[i].tag === tag) q.wait.splice(i, 1);
  if (q.cur?.tag !== tag) return false;
  q.cur = null;
  return true;
}

/**
 * POLISH 2 (tests/tap-cover.mjs, Messingküste W1): the wave banner or a card takes the toast's place. The banner wins:
 * an info toast with at least `rest` s left goes back to the front of the queue, a reply (or a short rest) ends.
 * Returns true when a toast left the screen.
 */
export function yieldMsg(q, now, rest) {
  if (!q.cur) return false;
  const left = restOf(q, now);
  if (q.cur.info && left >= rest) q.wait.unshift({ ...q.cur, ms: left * 1000 });
  q.cur = null;
  return true;
}

/**
 * QA 07.12. (Salzküste W10, „die alte Warnung kommt zurück“): a message that makes the messages with the same `tag`
 * untrue (lives star 'lost' after 'risk'). Those leave the queue and the screen, then msg shows at once (like a reply).
 * Returns 'show'.
 */
export function replaceMsg(q, msg, now, opts) {
  dropMsgs(q, msg.tag);
  return offerMsg(q, { ...msg, info: false }, now, false, opts);
}

/** New match or title: nothing shows, nothing waits. */
export function clearMsgs(q) {
  q.cur = null;
  q.wait.length = 0;
}

function trim(q, max) {
  while (q.wait.length > max) q.wait.splice(q.wait.findIndex((m) => m.info), 1); // the oldest info goes first
}

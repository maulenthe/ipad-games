// The sim tells the outside world what happened (for effects) through one function. It never reads an answer,
// so the game runs the same with or without a listener (tests run without).
let sink = null;
export function setEmitter(fn) { sink = fn; }
/** emit(kind, x, y, a, b) – numbers only, nothing is allocated. */
export function emit(kind, x, y, a, b) { if (sink) sink(kind, x, y, a, b); }

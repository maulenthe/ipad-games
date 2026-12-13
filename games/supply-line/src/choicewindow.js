// Choice windows with two or more cards: the milestone pick (SLC-019) and the Eisgang card after the thaw.
// Code-Atlas Scheibe 23: moved out of ui.js like menuwindow.js.
import { el } from './dom.js';
import { iconCanvas, goodIcon, artIcon } from './uiparts.js';

/** host = { openModal, closeModal, panelClass, lock } (lock: the window stays until a card is picked). */
export function createChoiceWindows({ openModal, closeModal, panelClass, lock }) {
  /**
   * SLC-019 Meilenstein-Wahl: one card per bonus (gain green, price red). The window stays until the player picks one;
   * the match is paused meanwhile (onModal). m = { title, text, taken, cards: [{ id, icon, name, plus, minus }] }.
   */
  function openMilestone(m, onPick) {
    const card = (o) => el('button', { class: 'modifier-card milestone-card', onclick: () => { closeModal(); onPick(o.id); } },
      el('span', { class: 'modifier-icon milestone-icon', 'aria-hidden': 'true' }, o.art ? artIcon(o.art, 32) : o.icon),
      el('span', { class: 'modifier-copy' }, el('b', {}, o.name), el('span', { class: 'ms-plus' }, /^\+/.test(o.plus) ? o.plus : `+ ${o.plus}`),
        ...(o.plusNow ?? []).map((s) => el('span', { class: 'ms-now' }, s)),
        el('span', { class: 'ms-minus' }, `− ${o.minus}`),
        ...(o.minusNow ?? []).map((s) => el('span', { class: 'ms-now' }, s))));
    // SL-071: the numbers of the match stand in the window – the veil hides the HUD.
    openModal(el('h2', {}, m.title), ...(m.now ? [el('p', { class: 'ms-status' }, m.now)] : []), el('p', { class: 'muted' }, m.text),
      el('div', { class: 'modifier-list' }, ...m.cards.map(card)), ...(m.taken ? [el('p', { class: 'muted small' }, m.taken)] : []));
    panelClass('modifiers', 'milestone');
    lock();
  }

  /**
   * QA idea 05.12. (Eisgang-Entscheidungskarte): the ice broke and a bank lost its way to the HQ. Two cards side by
   * side with the numbers of this match – build the way back or give the bank up. Closing („Später entscheiden“)
   * keeps the map line, which opens this window again. m = { title, now, text, later, way, give }:
   * way = { name, plus, goods: [{ good, text, bad }], minus, minusNow: [text], short (gold too low), act,
   *   off (text: no way, card disabled) }, give = { name, plus, plusNow: [text], lost: [{ type, n }], goods, act, confirm }.
   */
  function openThaw(m, onWay, onGive) {
    const goodRow = (g) => el('span', { class: `ms-now thaw-good${g.bad ? ' bad' : ''}` }, goodIcon(g.good, 16), el('span', {}, g.text));
    // QA 06.12.: the defence on each side – towers fed or dry (icons), free fields, next wave and gold for towers.
    const defRow = (d) => el('span', { class: `ms-now thaw-def${d.bad ? ' bad' : ''}` },
      ...(d.lead ? [el('span', {}, d.lead)] : []), ...(d.towers ?? []).map((x) => el('span', { class: 'thaw-b' }, iconCanvas(x.type, 18), `${x.n}×`)),
      el('span', {}, d.text));
    const w = m.way;
    const way = el('button', { class: `modifier-card thaw-card${w.off ? ' off' : ''}`, ...(w.off ? { disabled: '' } : {}),
      onclick: () => { closeModal(); onWay(); } },
    el('span', { class: 'thaw-top' }, el('span', { class: 'modifier-icon thaw-icon' }, iconCanvas('depot', 30)), el('b', {}, w.name)),
    el('span', { class: 'modifier-copy' },
      el('span', { class: 'ms-plus' }, `+ ${w.plus}`), ...w.goods.map(goodRow),
      el('span', { class: 'ms-minus' }, `− ${w.minus}`), ...w.minusNow.map((x) => el('span', { class: `ms-now${w.short ? ' bad' : ''}` }, x)),
      ...(w.star ? [el('span', { class: 'ms-now bad' }, w.star)] : []),
      ...(w.defense ?? []).map(defRow),
      el('span', { class: w.off ? 'ms-now thaw-off' : 'thaw-act' }, w.off ?? w.act)));
    const g = m.give;
    let armed = false;
    const hint = el('span', { class: 'thaw-act' }, g.act);
    const give = el('button', { class: 'modifier-card thaw-card', onclick: () => {
      // Two taps like „Abreißen“: the bank is gone for good.
      if (!armed) { armed = true; give.classList.add('armed'); hint.textContent = g.confirm; return; }
      closeModal();
      onGive();
    } },
    el('span', { class: 'thaw-top' }, el('span', { class: 'modifier-icon thaw-icon' },
      ...g.lost.slice(0, 1).map((x) => iconCanvas(x.type, 30))), el('b', {}, g.name)),
    el('span', { class: 'modifier-copy' },
      el('span', { class: 'ms-plus' }, `+ ${g.plus}`), ...g.plusNow.map((x) => el('span', { class: 'ms-now' }, x)),
      el('span', { class: 'ms-minus' }, `− ${g.minus}`),
      el('span', { class: 'ms-now thaw-lost' }, ...g.lost.map((x) => el('span', { class: 'thaw-b' }, iconCanvas(x.type, 18), `${x.n}×`))),
      ...g.goods.map(goodRow), ...(g.defense ?? []).map(defRow), hint));
    openModal(el('h2', {}, m.title), el('p', { class: 'ms-status' }, m.now), el('p', { class: 'muted' }, m.text),
      el('div', { class: 'thaw-cards' }, way, give),
      el('div', { class: 'end-buttons' }, el('button', { class: 'btn', onclick: closeModal }, m.later)));
    panelClass('modifiers', 'thaw');
  }

  return { openMilestone, openThaw };
}

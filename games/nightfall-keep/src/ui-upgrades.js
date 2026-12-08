// Upgrade tree panel: both paths side by side, level 2 above level 3, with costs, locks and before → after.
import { upgradeTree } from './sim/upgrade-tree.js';

const ROMAN = ['', 'I', 'II', 'III'];

/**
 * @param ui { el, fmt, icon(type, def, path), baseName }
 * @param opts { state, building, parts (wall sections that grow along), blocked (reason text or null),
 *   onUpgrade(path), onRefit(path) }
 */
export function upgradeTreeView(ui, { state, building, parts, blocked, onUpgrade, onRefit }) {
  const { el, fmt, icon } = ui;
  const day = state.phase === 'day';
  const tree = upgradeTree(state, building);

  function node(column, n) {
    const cost = n.cost * parts;
    const active = (n.status === 'buy' || n.status === 'refit') && day && !blocked;
    const head = n.status === 'done' ? '✓ gebaut'
      : n.status === 'buy' ? (day ? 'Ausbauen' : 'Am Tag')
        : n.status === 'refit' ? (day ? 'Umrüsten' : 'Am Tag')
          : '🔒 ' + n.reason;
    const lines = el('dl', { class: 'council-effects' }, ...n.delta.slice(0, 4).map(({ label, from, to }) =>
      el('div', {}, el('dt', {}, label), el('dd', {}, n.status === 'done' ? fmt(to) : fmt(from) + ' → ' + fmt(to)))));
    const poor = active && state.gold < cost;
    const attrs = {
      class: `tree-node l${n.level} ${n.status}${poor ? ' poor' : ''}${column.chosen ? ' chosen' : ''}`,
      'data-path': column.path, 'data-level': String(n.level),
    };
    const body = [
      el('span', { class: 'tree-title' }, icon(building.type, n.def, column.path),
        el('span', {}, el('b', {}, column.name + ' ' + ROMAN[n.level]), el('small', {}, 'Stufe ' + n.level))),
      lines,
      el('span', { class: 'tree-foot' }, head, n.status === 'buy' || n.status === 'refit'
        ? el('span', { class: 'opt-cost' }, '🪙 ' + fmt(cost)) : ''),
    ];
    if (!active) return el('div', attrs, ...body);
    const act = n.status === 'buy' ? onUpgrade : onRefit;
    return el('button', { ...attrs, class: attrs.class + ' btn', onclick: () => act(column.path) }, ...body);
  }

  const [a, b] = tree;
  return el('div', { class: 'tree', 'aria-label': 'Ausbaupfade' },
    el('div', { class: 'tree-root' }, '✓ ' + ui.baseName + ' I · ' + (building.path ? 'Pfad ' + tree.find(c => c.chosen).name : 'wähle einen Pfad')),
    el('div', { class: 'tree-fork', 'aria-hidden': 'true' }),
    node(a, a.nodes[0]), node(b, b.nodes[0]),
    node(a, a.nodes[1]), node(b, b.nodes[1]),
    ...(blocked ? [el('p', { class: 'opt-desc tree-blocked' }, blocked)] : []));
}

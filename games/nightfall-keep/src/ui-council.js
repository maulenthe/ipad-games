// Crown council as a tree: one column of round medallions per branch, lines between them, and one card below
// that shows the tapped decree with before → after and the button to decide it.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { councilReason, councilStatus } from './sim/council.js';
import { councilForecast } from './sim/council-forecast.js';
import { councilIcon } from './council-icons.js';

const STATUS_TEXT = { bought: 'Beschlossen', open: 'Jetzt wählbar', poor: 'Zu wenig Kronpunkte', locked: 'Gesperrt' };
const points = (n, fmt = String) => fmt(n) + ' ' + (n === 1 ? 'Kronpunkt' : 'Kronpunkte');

/**
 * @param ui { el, fmt }
 * @param opts { state, selected (decree id), onSelect(id), onBuy(id), onClose() }
 */
export function councilPanel({ el, fmt }, { state, selected, onSelect, onBuy, onClose }) {
  const free = state.council.points;
  const columns = CONFIG.council.branches.map(({ id: branch, name, nodes }) => {
    const { color, ink } = THEME.council[branch];
    return el('section', { class: 'council-branch', style: `--branch:${color};--branch-ink:${ink}` },
      el('h3', {}, name),
      ...nodes.map((id) => {
        const status = councilStatus(state, id);
        const { name: title, cost } = CONFIG.council.nodes[id];
        return el('button', {
          class: `council-node ${status}${id === selected ? ' selected' : ''}`, 'data-id': id,
          'aria-label': `${title} · ${STATUS_TEXT[status]} · ${points(cost)}`, 'aria-pressed': String(id === selected),
          onclick: () => onSelect(id),
        },
        el('span', { class: 'council-medal' }, councilIcon(id),
          status === 'bought' ? el('span', { class: 'council-badge done', 'aria-hidden': 'true' }, '✓')
            : status === 'locked' ? el('span', { class: 'council-badge lock', 'aria-hidden': 'true' }, '🔒')
              : el('span', { class: 'council-badge cost', 'aria-hidden': 'true' }, String(cost))),
        el('span', { class: 'council-name' }, title));
      }));
  });

  const node = CONFIG.council.nodes[selected];
  const branch = CONFIG.council.branches.find(b => b.nodes.includes(selected)).id;
  const status = councilStatus(state, selected);
  const reason = councilReason(state, selected);
  const bought = status === 'bought';
  const effects = councilForecast(state, selected);
  const action = el('button', { class: 'btn council-buy' + (reason ? '' : ' accent'), onclick: () => onBuy(selected) },
    bought ? 'Beschlossen' : 'Beschließen · ' + points(node.cost), ...(reason && !bought ? [el('small', {}, reason)] : []));
  action.disabled = Boolean(reason);
  const { color, ink } = THEME.council[branch];
  const card = el('div', { class: `council-card ${status}`, style: `--branch:${color};--branch-ink:${ink}` },
    el('span', { class: 'council-medal' }, councilIcon(selected)),
    el('div', { class: 'council-text' },
      el('h4', {}, node.name, el('small', {}, STATUS_TEXT[status])),
      el('p', {}, node.desc),
      el('dl', { class: 'council-effects' }, ...effects.map(({ label, before, after, unit }) =>
        el('div', {}, el('dt', {}, label), el('dd', {}, `${bought ? '' : fmt(before) + ' → '}${fmt(after)}${unit ? ' ' + unit : ''}`))))),
    action);

  return el('div', { class: 'panel council-panel' },
    el('header', { class: 'council-head' },
      el('h2', {}, 'Kronrat'),
      el('span', { class: 'council-points' + (free > 0 ? ' has-points' : '') }, '👑 ' + (free > 0 ? points(free, fmt) + ' frei' : 'Keine Kronpunkte frei')),
      el('button', { class: 'btn council-close', 'aria-label': 'Schließen', onclick: onClose }, '✕')),
    el('div', { class: 'council-tree' }, ...columns),
    card);
}

// Crown council as a tree: one row of round medallions per branch, from left to right, lines between them, and one card below
// that shows the tapped decree with before → after and the button to decide it.
import { CONFIG } from './config.js';
import { TEXT } from './texts.js';
import { THEME } from './theme.js';
import { icon } from './icons.js';
import { councilReason, councilStatus } from './sim/council.js';
import { councilForecast } from './sim/council-forecast.js';
import { councilIcon } from './council-icons.js';

/**
 * @param ui { el }
 * @param opts { state, selected (decree id), onSelect(id), onBuy(id), onClose() }
 */
export function councilPanel({ el }, { state, selected, onSelect, onBuy, onClose }) {
  const T = TEXT.council, fmt = TEXT.num;
  const free = state.council.points;
  const rows = CONFIG.council.branches.map(({ id: branch, nodes }) => {
    const { color, ink } = THEME.council[branch];
    return el('section', { class: 'council-branch', style: `--branch:${color};--branch-ink:${ink}` },
      el('h3', {}, T.branches[branch]),
      ...nodes.map((id) => {
        const status = councilStatus(state, id);
        const { cost } = CONFIG.council.nodes[id];
        const title = T.nodes[id].name;
        return el('button', {
          class: `council-node ${status}${id === selected ? ' selected' : ''}`, 'data-id': id,
          'aria-label': `${title} · ${T.status[status]} · ${T.points(cost)}`, 'aria-pressed': String(id === selected),
          onclick: () => onSelect(id),
        },
        el('span', { class: 'council-medal' }, councilIcon(id),
          status === 'bought' ? el('span', { class: 'council-badge done', 'aria-hidden': 'true' }, icon('check'))
            : status === 'locked' ? el('span', { class: 'council-badge lock', 'aria-hidden': 'true' }, icon('lock'))
              : el('span', { class: 'council-badge cost', 'aria-hidden': 'true' }, fmt(cost))),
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
    el('span', {}, bought ? T.status.bought : T.decide(node.cost)), ...(reason && !bought ? [el('small', {}, reason)] : []));
  action.disabled = Boolean(reason);
  const { color, ink } = THEME.council[branch];
  const card = el('div', { class: `council-card ${status}`, style: `--branch:${color};--branch-ink:${ink}` },
    el('span', { class: 'council-medal' }, councilIcon(selected)),
    el('div', { class: 'council-text' },
      el('h4', {}, T.nodes[selected].name, el('small', {}, T.status[status])),
      el('p', {}, T.nodes[selected].desc),
      el('dl', { class: 'council-effects' }, ...effects.map(({ label, before, after, unit }) =>
        el('div', {}, el('dt', {}, label), el('dd', {}, `${bought ? '' : fmt(before) + ' → '}${fmt(after)}${unit ? ' ' + unit : ''}`))))),
    action);

  return el('div', { class: 'panel council-panel' },
    el('header', { class: 'panel-head' },
      el('h2', {}, T.name),
      el('span', { class: 'council-points' + (free > 0 ? ' has-points' : '') }, icon('crown'), T.free(free)),
      el('span', { class: 'council-source' }, T.source(CONFIG.council.pointsPerNight, CONFIG.council.pointsPerBoss)),
      el('button', { class: 'btn icon-btn', 'aria-label': TEXT.close, onclick: onClose }, icon('close'))),
    el('div', { class: 'council-tree' }, ...rows),
    card);
}

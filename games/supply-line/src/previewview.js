// Wave preview (Code-Atlas Scheibe 23, from ui.js setPreview): the children of the open preview. Pure DOM building –
// the open/fold state and the redraw key stay in ui.js.
import { CONFIG } from './config.js';
import { el } from './dom.js';
import { t, LOCALE } from './i18n.js';
import { previewRow, coverGoldText, coverStep, coverSeconds, scopedHead } from './wavebar.js';
import { enemyIcon, jumpBadge, keepBar, needBarEl, COVER_ADVICE, PREVIEW_MORE, previewCount, previewCoverShown, moreWarn, finaleChip } from './uiparts.js';

/** QA-SOFORT 16.12.: „mit deinen Türmen, wenn du die Bauphase abwartest“ over the cause when calling now costs more. */
const condLine = (supply) => (supply.cond ? [el('small', {}, supply.cond)] : []);

/**
 * args: the arguments of ui.setPreview [label, items, piers, ratio, cover, more, supply, steer, finale, ahead].
 * open: the „Details“ part is open. onFold: a tap on the head. onMore: a tap on „Details“.
 * Returns { split, nodes } (split: several fronts, one count column each).
 */
export function previewNodes([label, items, piers, ratio, cover, more, supply0, steer, finale, ahead], { handlers, open, onFold, onMore }) {
  // QA-Spaß 13.12.: beside a finale that does not hold clean, the forecast names its scope („Diese Welle: ✓ hält“).
  const supply = supply0 && finale && finale.level !== 'ok' ? { ...supply0, text: scopedHead(supply0.text) } : supply0;
  const sec = coverSeconds(cover);
  const step = coverStep(cover, supply); // SL-041
  const split = !!piers && piers.length > 1;
  // Clean-Pass 2026-12-03 (QA): the head names the wave and its size once („Welle 15 · 73 Gegner“).
  // HUD-Entwurf (CEO 09.12.): „Welle 9“ as the headline, the size muted beside it – like the tower panel's head.
  const title = [el('b', {}, label), el('small', {}, previewCount(items)), el('em', {}, '▾')];
  const head = split
    ? el('span', { class: 'chip head fold', role: 'button', 'aria-label': t('Vorschau zuklappen'), onclick: onFold },
      el('span', { class: 'preview-label' }, ...title), ...piers.map((p) => el('i', {}, p)))
    : el('span', { class: 'preview-label fold', role: 'button', 'aria-label': t('Vorschau zuklappen'), onclick: onFold }, ...title);
  // Clean-Pass 2026-12-03 (QA + Art): the preview shows what to do; „In Reichweite“ only when it asks for a step.
  // Strength, enemy growth and a good reach stand behind „Details“ (Studio rule: details on a tap).
  const coverAct = sec != null && previewCoverShown(cover, step);
  const coverChip = sec != null ? el('span', { class: `chip cover ${cover.level ?? (cover.low ? 'low' : 'good')}` },
    el('span', {}, t('In Reichweite')), el('b', {}, `${sec} s`),
    el('small', {}, `${split && (cover.low || cover.level === 'fair') ? `${piers[cover.route] ?? ''}: ` : ''}${cover.low ? t('zu kurz, rot: kein Turm')
      : cover.level === 'fair' ? t('knapp · gut ab {n} s', { n: cover.goal ?? CONFIG.preview.coverGoodSeconds })
        : t('je Gegner · gut ab {n} s ✓', { n: cover.goal ?? CONFIG.preview.coverGoodSeconds })}`),
    // SL-041: with an ammo shortage in the forecast the supply step comes first (coverStep).
    ...(step.advice ? [el('small', { class: 'act' }, step.text ?? COVER_ADVICE[step.advice])] : []),
    // QA 2026-12-02: idle gold before the wave, not only in the report after the lost lives.
    ...(step.gold ? [el('small', { class: 'act gold' }, coverGoldText(step.gold))] : [])) : null;
  const strChip = ratio ? el('span', { class: 'chip str' },
    el('span', { class: ratio >= CONFIG.preview.strongRatio ? 'up' : '' }, `${t('Stärke')} `, el('b', {}, `×${ratio.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`)),
    ...(more ? [el('span', { class: `cnt${moreWarn(more, supply) ? ' up' : ''}` }, `${t('Gegner')} `,
      el('b', {}, String(more.count)), more.diff ? el('em', {}, ` (${more.diff > 0 ? '+' : '−'}${Math.abs(more.diff)})`) : '')] : []),
    el('small', {}, moreWarn(more, supply) ? t('Mehr Gegner: mehr Munition nötig') : t('zur letzten Welle'))) : null;
  // Clean-Pass 2026-12-03 (Art): the empty share of a forecast loss stands behind „Details“, first.
  const detailChip = supply?.detail ? el('span', { class: 'chip sdetail' }, el('span', {}, supply.detail)) : null;
  const extra = [detailChip, strChip, coverAct ? null : coverChip].filter(Boolean);
  // QA-Spaß 06.12. (Frostsee, Probe Werk-Vorrang): „Luft-Welle: ★ Flakwerk?“ – one tap gives the works ★.
  // Probe „★ als Tausch“ (QA-Spaß 14.12., Frostsee): both ways with their ♥, one tap per way.
  const swapChip = steer?.ways ? el('div', { class: `chip supply steer swap${steer.flip ? ' flip' : ''}` }, el('b', {}, steer.text),
    ...(steer.flip ? [el('small', { class: 'flip' }, steer.flip)] : []),
    ...steer.ways.map((w) => el('button', { class: `way${w.best ? ' best' : ''}${w.lost ? ' lost' : ''}${w.now ? ' now' : ''}`, 'aria-pressed': String(w.now),
      onclick: () => handlers.onSteer?.(w.id, w.rivals) }, el('span', {}, `★ ${w.name}`), el('em', {}, w.result)))) : null;
  const steerChip = steer?.ways ? swapChip : steer ? el('button', { class: 'chip supply go steer', 'aria-label': steer.text, onclick: () => handlers.onSteer?.(steer.id, steer.rivals) },
    el('b', {}, steer.text), el('span', { class: 'sgo' }, t('★ geben')), ...(steer.note ? [el('small', {}, steer.note)] : []), ...(steer.cost ? [el('small', { class: `steer-cost${steer.price ? ' warn' : ''}` }, steer.cost)] : [])) : null;
  return { split, nodes: [head, ...(steerChip ? [steerChip] : []),
    // Spielgefühl 2026-12-01: an enemy type the match has not met yet carries a „neu“ badge.
    // QA 2026-12-02: the badge sits in the name cell, so the front counts keep their columns.
    ...items.flatMap((it) => {
      const row = previewRow(it, piers);
      const chip = el('span', { class: `chip${row.boss ? ' is-boss' : ''}${row.fresh || row.surge ? ' is-new' : ''}` }, enemyIcon(it.type),
        el('span', { class: 'nm' }, row.name, ...(row.boss ? [el('em', { class: 'new boss-tag' }, 'Boss')] : []),
          ...(row.fresh ? [el('em', { class: 'new' }, t('neu'))] : []), ...(row.surge ? [el('em', { class: 'new' }, t('mehr'))] : [])), el('b', {}, row.count),
        ...row.fronts.map((n) => el('i', {}, n)));
      // Clean-Pass 2026-12-03 (QA): what the new type does and its counter, once, under its row.
      return it.line ? [chip, el('small', { class: 'new-line' }, it.line)] : [chip];
    }),
    // Flugzeuge erklären (Gesellschafter 20.12.): one wave before the first air wave the preview warns – „Flieger · Welle 11“.
    ...(ahead ? [el('span', { class: 'chip is-new ahead' }, enemyIcon(ahead.type), el('span', { class: 'nm' }, CONFIG.enemies[ahead.type].name, el('em', { class: 'new' }, t('Welle {n}', { n: ahead.ahead })))),
      el('small', { class: 'new-line' }, ahead.line)] : []),
    // QA 2026-12-01: supply is the core of the game – did the ammo last in the last wave?
    // Spielgefühl (v0.65.0): with empty towers the line is a button – „Zeigen ›“ marks them on the map.
    ...(supply ? [supply.show
      ? el('button', { class: `chip supply go ${supply.level ?? 'low'}`, 'aria-label': supply.pole ? (supply.pole.field ? t('Bauplatz zeigen') : t('Stange zeigen')) : t('Leere Türme zeigen'), onclick: () => handlers.onSupplyTap?.(supply.pole) },
        // Erstspieler-Pass (CEO 03.12.): the word names where the tap leads („Labor ›“, „Forschung ›“, „HQ ›“).
        el('b', {}, supply.text), ...jumpBadge(supply), el('span', { class: `sgo${supply.poor ? ' poor' : ''}` }, supply.go ?? t('Zeigen ›')), ...keepBar(supply),
        // QA 2026-12-02 (Kohlental W6/W7): a forecast with lost lives names the cause first.
        ...condLine(supply),
        ...(supply.cause ? [el('small', { class: 'need' }, supply.cause)] : []),
        ...(supply.guard ? [el('small', { class: 'need' }, supply.guard)] : []),
        ...(supply.need ? [needBarEl(supply.need)] : []),
        // v0.108.0: on Normal the forecast has no step (hint null) – no empty line, no „null“.
        ...(supply.hint ? [el('small', { class: 'act' }, supply.hint)] : []))
      : el('span', { class: `chip supply ${supply.ok ? 'ok' : supply.level ?? 'low'}` },
        el('b', {}, supply.text), ...jumpBadge(supply), ...keepBar(supply), ...condLine(supply), ...(supply.cause ? [el('small', { class: 'act' }, supply.cause)] : []),
        ...(supply.guard ? [el('small', {}, supply.guard)] : []),
        ...(supply.hint ? [el('small', {}, supply.hint)] : []))] : []),
    // POLISH 1.1 (CEO 03.12., Kohlental W10): idle gold as upgrades holds the wave – a tap shows the first tower.
    ...(supply?.gold ? [supply.gold.id != null ? el('button', { class: 'chip supply go ok goldplan', 'aria-label': supply.gold.text, onclick: () => handlers.onAlertTap?.(supply.gold.id) },
      el('b', {}, supply.gold.text), el('span', { class: 'sgo' }, t('Turm ›')), el('small', { class: 'act' }, supply.gold.note))
      // Ernte 07.12.: on Normal and Eisern no tower to tap – the gold's potential and the player's choice.
      : el('span', { class: 'chip supply ok goldplan' }, el('b', {}, supply.gold.text), el('small', { class: 'act' }, supply.gold.note))] : []),
    // SL-Lead 12.12. (QA-Spaß Nordlager): Ausblick aufs Finale – the march to the last wave; a tap shows the plan's tower.
    ...(finale ? [finaleChip(finale, handlers)] : []),
    ...(coverAct ? [coverChip] : []),
    ...(extra.length ? [el('button', { class: 'btn pmore', 'aria-expanded': String(open), onclick: onMore },
      open ? PREVIEW_MORE.open : PREVIEW_MORE.closed)] : []),
    ...(open ? extra : [])] };
}

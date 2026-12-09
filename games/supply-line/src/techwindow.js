// The research window (SL-027): branch columns, one row per depth, SVG lines between the nodes, the detail card of the
// picked node with one clear action. Moved out of ui.js (Code-Atlas, CEO 08.12.); `host` is the HUD:
// { handlers, openModal, closeModal, panelClass, showToast }.
import { t } from './i18n.js';
import { el } from './dom.js';
import { drawTechIcon } from './icons.js';
import { techNodeView, reqView } from './techview.js';
import { iconCanvas } from './ui.js';

/**
 * SL-027: research as an illustrated tree. Branch columns, one row per depth, lines from each
 * node to its successors (SVG behind the nodes). Tap a node: the detail card below shows what it
 * does and what it costs; the button there researches it (choice shows its effect first).
 */
let techPick = null;
export function openTechWindow(host, picked = techPick, fresh = null, reveal = false) {
  const { handlers, openModal, closeModal, panelClass, showToast } = host;
  const openTech = (id, f = null, r = false) => openTechWindow(host, id, f, r);
  const m = handlers.getTechModel();
  const all = m.branches.flatMap((br) => br.nodes);
  const byId = new Map(all.map((n) => [n.id, n]));
  const branchOf = new Map(m.branches.flatMap((br) => br.nodes.map((n) => [n.id, br.id])));
  // Default pick: the first node you can research now, else the first one that is still open.
  if (!byId.has(picked)) picked = (all.find((n) => n.state === 'ok') ?? all.find((n) => n.state !== 'done') ?? all[0])?.id;
  techPick = picked;
  const rows = 1 + Math.max(0, ...all.map((n) => n.depth));
  const STATE_TAG = { done: t('Erforscht'), ok: t('Bereit'), poor: t('Zu wenig FP'), locked: t('Gesperrt'), soon: t('Bald'), closed: t('Nicht gewählt') };
  const nodeEls = new Map();

  const branchIx = new Map(m.branches.map((br, i) => [br.id, i]));
  const branchEls = m.branches.map((br, bi) => {
    const rowEls = [];
    for (let d = 0; d < rows; d++) {
      // Nodes that need research from a branch to the left sit on the left (short lines).
      const side = (n) => Math.min(bi, ...n.requires.map((r) => branchIx.get(branchOf.get(r))));
      const inRow = br.nodes.filter((n) => n.depth === d).sort((a, b) => side(a) - side(b));
      // Probe „Forschung mit Weiche“: the two sides of a switch stand next to each other with „oder“ between them.
      for (let i = 0; i < inRow.length; i++) {
        const j = inRow.findIndex((x) => x.id === inRow[i].pair);
        if (j > i + 1) inRow.splice(i + 1, 0, ...inRow.splice(j, 1));
      }
      const nodeBtns = inRow.map((n) => {
        const c = el('canvas', { width: 88, height: 88 });
        const ctx = c.getContext('2d');
        ctx.scale(2, 2);
        drawTechIcon(ctx, n.id, 22, 22, 42);
        // Clean-Pass 2026-12-03 (Art): one price line (brass = affordable, grey = not yet), none when researched.
        const v = techNodeView(n);
        const b = el('button', {
          class: `tnode ${n.state}${n.repeat ? ' repeat' : ''}${n.id === picked ? ' picked' : ''}${n.id === fresh ? ' fresh' : ''}`,
          'aria-label': `${n.name}: ${STATE_TAG[n.state]}`,
          onclick: () => openTech(n.id, null, true),
        },
        el('span', { class: 'disc' }, c, n.state === 'locked' || n.state === 'soon' ? el('i', { class: 'lock' }, '🔒') : n.state === 'done' ? el('i', { class: 'tick' }, '✓') : '',
          v.badge ? el('i', { class: 'lvl' }, v.badge) : ''), // SLC-018: level of a repeatable node
        el('b', {}, n.name),
        el('small', { class: v.footTone }, v.foot));
        nodeEls.set(n.id, b);
        return b;
      });
      const cells = [];
      inRow.forEach((n, i) => {
        if (i && inRow[i - 1].pair === n.id) cells.push(el('span', { class: 'tor', 'aria-hidden': 'true' }, t('oder')));
        cells.push(nodeBtns[i]);
      });
      // Weiche on every map (05.12.): a row with a switch pair and a third node narrows its nodes, „oder“ overlaps the gap.
      const tight = inRow.length >= 3 && inRow.some((x) => x.pair);
      // Probe Meisterstufe (Polarnacht 09.12.): four nodes in one row (Notreserve, Meisterstufe and a switch) – narrower still.
      rowEls.push(el('div', { class: tight ? `trow tight${inRow.length >= 4 ? ' tight4' : ''}` : 'trow' }, ...cells));
    }
    return el('div', { class: `tbranch ${br.id}` }, el('h3', {}, br.name), ...rowEls);
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'tlinks');
  const tree = el('div', { class: 'ttree' }, svg, ...branchEls);

  // Detail card of the picked node: name, effect, cost, prerequisites, one clear action.
  const n = byId.get(picked);
  let detail = el('div', { class: 'tdetail' });
  if (n) {
    const c = el('canvas', { width: 112, height: 112 });
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    drawTechIcon(ctx, n.id, 28, 28, 54);
    // Clean-Pass 2026-12-03 (Art): the button carries the state („Erforschen · 120 FP“ or „Noch 108 FP“);
    // no state chip, no „Dir fehlen …“ line, the prerequisite line only when there is one.
    const v = techNodeView(n, n.pair ? byId.get(n.pair)?.name : null);
    const action = el('button', {
      class: `btn ${v.button.ok ? 'primary' : 'off'}`,
      onclick: () => {
        if (!v.button.ok) { if (n.reason) showToast(n.reason); return; }
        const err = handlers.onResearch(n.id);
        if (err) showToast(err); else openTech(n.id, n.id, true);
      },
    }, v.button.label);
    // POLISH 3 (QA 05.12.): a met prerequisite reads „✓ Fließband“, not „Braucht: Fließband oder …“.
    const req = reqView(n, (r) => byId.get(r)?.state, (r) => byId.get(r)?.name ?? r);
    const reqLine = !req ? '' : req.met ? el('span', { class: 'req' }, el('em', { class: 'met' }, `✓ ${req.names.join(' · ')}`))
      : el('span', { class: 'req' }, t('Braucht: '), ...req.items.flatMap((r, i) => [
        // Weiche II (05.12.): an `anyOf` node needs one side of the first switch – „A oder B“
        i && req.or ? `${t('oder')} ` : '',
        el('em', { class: r.met ? 'met' : '' }, r.name)]));
    // Probe „Forschung mit Weiche“: before → after in numbers, and which node the switch closes.
    const delta = n.delta?.length
      ? el('div', { class: 'tdelta' }, ...n.delta.map((r) => el('span', {}, `${r.label}: `, el('s', {}, r.before), ' → ', el('b', {}, r.after))))
      : '';
    const pairLine = n.pair && n.state !== 'closed' && n.state !== 'done'
      ? el('span', { class: 'req switch' }, t('Weiche: schließt „{name}“', { name: byId.get(n.pair)?.name ?? n.pair }))
      : '';
    detail = el('div', { class: `tdetail ${n.state}` },
      el('span', { class: 'disc big' }, c),
      el('div', { class: 'txt' },
        el('div', { class: 'tname' }, el('b', {}, n.name)),
        el('p', {}, n.desc),
        delta,
        reqLine,
        pairLine),
      action);
  }

  openModal(
    el('div', { class: 'tech-head' }, el('h2', {}, t('Forschung')),
      el('span', { class: 'prog' }, t('{done}/{total} erforscht', { done: m.done, total: m.total })),
      el('span', { class: 'fp' }, t('{n} FP', { n: m.fp }),
        // „Forschung vertiefen“ (05.12.): what the labs make – a second lab shows its worth here
        m.fpRate ? el('small', {}, t(' · +{n}/min', { n: m.fpRate })) : '')),
    el('p', { class: 'muted' }, t('Labore machen aus Bolzen Forschungspunkte (FP). Jeder Bolzen für die Forschung fehlt deinen Türmen.')),
    // QA-Spaß 05.12.: the price ladder before the first switch – plan „deep or wide“ and whether a second lab pays.
    m.ladder ? el('p', { class: 'tladder' }, m.ladder) : '',
    // SL-031: without a lab the panel shows the next step first (FP come only from labs).
    // QA 05.12.: the Forschungsakte – say how many switches are free and that they need no lab.
    m.freeSwitch ? el('div', { class: 'tnext' }, iconCanvas('lab', 30),
      el('span', {}, el('b', {}, t('Forschungsakte: {n} Weiche gratis, auch ohne Labor.', { n: m.freeSwitch })),
        m.labs ? '' : t(' Für weitere Weichen brauchst du ein Labor.'))) :
    m.labs ? '' : el('div', { class: 'tnext' }, iconCanvas('lab', 30),
      el('span', {}, el('b', {}, t('Du hast noch kein Labor.')), t(' Baue eins. Dann bekommst du FP.')),
      el('button', { class: 'btn primary', onclick: () => { closeModal(); handlers.onPickTool('lab'); } }, t('Labor wählen'))),
    tree,
    detail,
    // QA 05.12. (Hafenfestung, 1180 × 820): the tree is taller than the window – the way back stays at the bottom.
    el('button', { class: 'btn wide stick-foot', onclick: closeModal }, t('Zurück zum Spiel')),
  );
  panelClass('wide');

  // Lines need the laid-out positions: draw them once the modal is in the DOM.
  requestAnimationFrame(() => {
    // SLC-018: the repeatable nodes add a row – after a tap the detail card (with its button) stays in view on 1180 × 820
    if (reveal) detail.scrollIntoView?.({ block: 'nearest' });
    const box = tree.getBoundingClientRect();
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', box.height);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    for (const node of all) {
      const to = nodeEls.get(node.id)?.querySelector('.disc');
      for (const r of node.requires) {
        const from = nodeEls.get(r); // start below the label, so a line never crosses text
        if (!from || !to) continue;
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - box.left; const y1 = a.bottom - box.top;
        const x2 = b.left + b.width / 2 - box.left; const y2 = b.top - box.top;
        const my = (y1 + y2) / 2;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`);
        // Clean-Pass 2026-12-03 (Art): every line solid – patina green when both are researched, grey otherwise.
        const st = byId.get(r).state === 'done' && node.state === 'done' ? 'done' : 'shut';
        p.setAttribute('class', `${st}${branchOf.get(r) !== branchOf.get(node.id) ? ' far' : ''}`);
        svg.append(p);
      }
    }
  });
}

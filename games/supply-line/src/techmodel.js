// Code-Atlas (Kurs 4, Scheibe 22): the research window model, moved out of main.js. Pure reads of the match state;
// the window (techwindow.js) draws it.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { offeredDepth } from './techview.js';
import { checkResearch, hasTech, techAllowed, closedBy, techCost, missingReqs, missingText, switchLadder, techLevel } from './sim/tech.js';
import { techDelta, ladderText } from './techdelta.js';
import { acidVulnNote } from './infomodel.js';

/** FP per minute from all labs, measured by the flow sampler (null while measuring or without a lab). */
export function labRate(state, flow) {
  let sum = 0;
  let any = false;
  for (const b of state.buildings) {
    if (b.type !== 'lab') continue;
    const r = flow.perMinute(state, b, 'made', 'fp');
    if (r === null) return null;
    sum += r;
    any = true;
  }
  return any ? Math.round(sum) : null;
}

/** The research tree as the window shows it: head numbers and every offered node with its state and reason. */
export function techModel(state, fpRate) {
  const T = CONFIG.tech;
  const ids = Object.keys(T.nodes).filter((id) => techAllowed(state, id));
  const offered = new Set(ids);
  // SLC-018: repeatable nodes sit one row below the deepest node of the tree and never count as „erforscht“
  const once = ids.filter((id) => !T.nodes[id].repeat);
  const deepest = Math.max(0, ...once.map((id) => offeredDepth(id, T.nodes, offered)));
  return {
    fp: Math.floor(state.fp),
    labs: state.buildings.filter((b) => b.type === 'lab').length, // SL-031: no lab → the panel shows the next step
    freeSwitch: state.kits?.switch ?? 0, // QA 05.12.: Forschungsakte – the head says how many switches are free
    fpRate, // „Forschung vertiefen“ (05.12.): FP per minute of all labs – a second lab shows its worth
    // QA-Spaß 05.12.: the price ladder with time – plan „deep or wide“ before the first switch
    ladder: ladderText(switchLadder(state), Math.floor(state.fp), fpRate),
    done: once.filter((id) => hasTech(state, id)).length,
    total: once.length,
    branches: T.branches.map((br) => ({
      id: br.id,
      name: br.name,
      nodes: ids.filter((id) => T.nodes[id].branch === br.id).map((id) => {
        const n = T.nodes[id];
        const cost = techCost(state, id); // Probe „Forschung mit Weiche“: each further switch costs more
        const c = checkResearch(state, id);
        let st = 'ok';
        const closed = closedBy(state, id); // Probe „Forschung mit Weiche“: the other side was chosen
        if (hasTech(state, id)) st = 'done';
        else if (n.soon) st = 'soon';
        else if (closed) st = 'closed';
        else if (!c.ok && missingReqs(state, id).length) st = 'locked'; // Weiche II: `anyOf` needs one side only
        else if (!c.ok) st = 'poor';
        let reason = '';
        if (st === 'locked') reason = t('Erforsche zuerst: {list}.', { list: missingText(state, id) });
        else if (st === 'poor') reason = state.fp < cost ? t('Dir fehlen {n} FP.', { n: Math.ceil(cost - state.fp) }) : c.reason;
        else if (st === 'soon') reason = t('Kommt mit {v}.', { v: n.soon });
        else if (st === 'closed') reason = `${c.reason}.`;
        return {
          id, name: n.name, desc: id === 'chainE' && acidVulnNote(state.mapId) ? `${n.desc} ${acidVulnNote(state.mapId)}` : n.desc, cost, state: st, reason,
          // Clean-Pass 2026-12-03 (Art): depth from the offered prerequisites – a node never floats below a gap without a line.
          depth: n.repeat ? deepest + 1 : offeredDepth(id, T.nodes, offered), requires: n.requires.filter((r) => ids.includes(r)),
          repeat: !!n.repeat, level: n.repeat ? techLevel(state, id) : 0, // SLC-018 Wiederholbare Forschung
          // FP still missing (poor) – shown as "noch 40 FP" on the node
          missing: st === 'poor' ? Math.max(0, Math.ceil(cost - state.fp)) : 0,
          // Probe „Forschung mit Weiche“: the other side of the switch and the effect before → after (techdelta.js).
          pair: n.pair && ids.includes(n.pair) ? n.pair : null,
          anyOf: !!n.anyOf, // Weiche II: „Braucht: A oder B“
          delta: st === 'done' || st === 'closed' ? [] : techDelta(state, id),
        };
      }),
    })).filter((br) => br.nodes.length),
  };
}

/** True when any node can be researched right now (the research button glows). */
export function anyResearchable(state) {
  return Object.keys(CONFIG.tech.nodes).some((id) => checkResearch(state, id).ok);
}

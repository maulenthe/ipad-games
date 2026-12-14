// Netz verständlich Teil 3 + QA 2026-12-04 (moved out of main.js, Code-Atlas Scheibe 38): towers whose ammo runs out
// soon in this wave, and the jammer that holds the carriers of thirsty towers. Two map lines for the banner.
// createSoonLines(host) → { update, list, soonOf, radioLine, soonLine, jammerSpot }
//   host: { state: () => state, flow }
import { createSoonWatch, soonStep } from './ammosoon.js';
import { radioHole } from './sim/jammer.js';
import { def } from './sim/network.js';
import { actDry } from './hints.js';
import { t } from './i18n.js';

export function createSoonLines(host) {
  const watch = createSoonWatch(); // QA 04.12.: only towers whose supply does not keep up
  let soon = []; // [{ id, secs }], fewest seconds first – measured from the falling stock (flow.drain)
  let soonAt = -1;
  let hole = null; // carriers to dry or soon-dry towers that stand in a radio hole (radioHole)

  /** Refreshed a few times per second. */
  function update(now) {
    if (now - soonAt < 0.25) return;
    soonAt = now;
    hole = null;
    const state = host.state();
    soon = watch.update(state, host.flow);
    if (state.phase !== 'wave') return;
    const ids = soon.map((x) => x.id);
    for (const b of state.buildings) if (def(b.type).tower && (b.status === 'noAmmo' || b.status === 'lowAmmo')) ids.push(b.id);
    hole = ids.length ? radioHole(state, ids) : null;
  }

  /** Probe Störsender: a jammer holds the carriers – that is the one cause on the map, not „Baue ein Depot“. */
  function radioLine() {
    if (!hole) return null;
    return { kind: 'warn', id: 'radio', focus: 'jammer:', text: t('Störsender hält {n} Träger an', { n: hole.count }),
      act: t('Wege abseits vom Pfad fahren weiter.') };
  }

  /** One map line before towers run dry, with the step of the empty warning (soonStep). */
  function soonLine() {
    const first = soon[0];
    if (!first) return null;
    const state = host.state();
    const b = state.buildings.find((x) => x.id === first.id);
    if (!b) return null;
    const ids = soon.filter((x) => state.buildings.find((y) => y.id === x.id)?.type === b.type).map((x) => x.id);
    const step = soonStep(state, b, ids);
    const text = soon.length === 1 ? t('Munition reicht noch ~{n} s', { n: first.secs }) : t('{k} Türme: Munition reicht noch ~{n} s', { k: soon.length, n: first.secs });
    return { kind: 'warn', id: `soon:${b.type}`, focus: b.id, text, act: step?.act ?? actDry(b.type, state) };
  }

  return {
    update,
    list: () => soon,
    soonOf: (id) => soon.find((x) => x.id === id)?.secs ?? null,
    radioLine,
    soonLine,
    /** „Zeigen ›“: the jammer that holds most of the carriers ({ x, y } in tiles), or null. */
    jammerSpot: () => radioHole(host.state()) ?? hole,
  };
}

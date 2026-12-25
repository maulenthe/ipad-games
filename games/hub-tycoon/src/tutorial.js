// The guided first level: one sentence and one finger at a time. Pure, reads the state only.
import { CITY, distanceKm } from './sim/geo.js';
import { nextRoute } from './sim/network.js';

/** { text, wait?, cities?: [from, to], plane?, route? } or null when nothing needs explaining. */
export function tutorial(state) {
  const ids = Object.keys(state.cities);
  if (!state.routes.length) {
    const [a, b] = ids;
    return { wait: true, cities: [a, b], text: `Zieh mit dem Finger von ${CITY[a].name} nach ${CITY[b].name}.` };
  }
  const alone = ids.find((id) => !state.routes.some((r) => r.a === id || r.b === id));
  if (alone) {
    const near = ids.filter((id) => id !== alone).sort((x, y) => distanceKm(alone, x) - distanceKm(alone, y))[0];
    return { cities: [near, alone], text: `${CITY[alone].name} ist neu. Zieh eine Route dorthin.` };
  }
  // The key move: take an aircraft from a calm route to one that needs help.
  const flying = (route) => state.planes.filter((p) => p.route === route.id);
  const parked = state.planes.find((p) => p.route === null && p.at === null);
  const empty = state.routes.find((r) => !flying(r).length);
  if (parked) return { text: 'Unten steht ein freies Flugzeug. Zieh es auf eine volle Route.' };
  const hot = ids.filter((id) => state.cities[id].ring > 0).sort((x, y) => state.cities[y].ring - state.cities[x].ring)[0];
  const crowd = hot && state.cities[hot].waiting.map((dest) => nextRoute(state, hot, dest)).find(Boolean);
  const goal = empty ?? crowd;
  if (!goal || state.routes.length < 2) return null;
  const plane = state.planes.find((p) => p.route !== goal.id);
  if (!plane) return null;
  return { plane: plane.id, route: goal.id,
    text: empty ? 'Diese Route hat kein Flugzeug. Zieh eins von einer anderen herüber.' : `${CITY[hot].name} läuft über. Zieh ein Flugzeug auf diese Route.` };
}

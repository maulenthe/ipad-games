// Every word of the game in one place (German first).
import { CONFIG } from './config.js';

export const TEXT = {
  title: 'Railhold',
  first: ['Zieh einen Turm auf den Hügel.', 'Zieh eine Linie vom Depot zum Turm.'],
  resume: 'Weiterspielen', fresh: 'Neue Partie', sure: 'Wirklich neu?',
  pause: 'Pause', go: 'Weiter', speed: 'Tempo',
  noLine: `Mehr als ${CONFIG.line.max} Linien gehen nicht`,
  noGold: 'Dafür fehlt Gold',
  noFit: 'Passt hier nicht',
  why: { water: 'Zu nass', wood: 'Hier steht Wald', road: 'Mitten auf dem Weg', full: 'Hier ist kein Platz', far: 'Zu weit vom Weg' },
  seconds: (n) => `${n >= 99 ? '99+' : Math.round(n)} s`,
  perMinute: (n) => `${Math.round(n)}/min`,
  remove: 'Linie einziehen', up: 'Ausbau', sell: 'Verkaufen',
  buy: { bolt: 'Bolzenturm', shell: 'Granatturm', line: 'Linie', train: 'Zug', wagon: 'Wagen' },
  gold: 'Gold',
  special: {
    gold: ['Goldader', 'Reiche Mine, aber dicht am Weg'],
    marsh: ['Weg fluten', 'Der Feind watet halb so schnell'],
    clear: ['Wald roden', 'Zwei Hügel nah am Tor werden frei'],
    depot: ['Zweites Depot', 'Im Osten, mit Linie und zwei Zügen'],
  },
  won: 'Das Tor hält.', lost: 'Das Tor ist gefallen.',
  wonWhy: (gate) => `Alle ${CONFIG.waves.count} Angriffe abgewehrt, ${gate} von ${CONFIG.gate.hp} Leben übrig.`,
  lostWhy: (w) => `Der Feind brach im ${ROAD[w.road]} durch. ${!w.towers ? 'Dort stand kein Turm.' : w.down ? `${w.down} von ${w.towers} Türmen dort waren zerstört.` : w.silent ? `${w.silent} von ${w.towers} Türmen dort waren leer.` : 'Dort fehlte Feuerkraft.'}`,
  held: (n) => `${n} von ${CONFIG.waves.count} Angriffen`,
  again: 'Noch eine Partie',
  error: 'Etwas ist schiefgelaufen. Dein Spielstand ist gesichert.', reload: 'Neu laden',
  rotate: 'Bitte das iPad quer halten.',
};
const ROAD = { nw: 'Nordwesten', ne: 'Nordosten', se: 'Südosten', sw: 'Südwesten' };

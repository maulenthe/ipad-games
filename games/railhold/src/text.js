// Every word of the game in one place (German first).
import { CONFIG } from './config.js';

export const TEXT = {
  title: 'Railhold',
  first: 'Zieh die erste Linie.',
  resume: 'Weiterspielen', fresh: 'Neue Partie', sure: 'Wirklich neu?',
  pause: 'Pause', go: 'Weiter', speed: 'Tempo',
  choose: 'Was braucht dein Netz?',
  noLine: 'Keine Linie frei',
  noFit: 'Passt hier nicht',
  every: (a, b) => (a && a !== b ? `${a} → ${b} s` : `${b} s`),
  cargo: (a, b) => `${a} → ${b}`,
  remove: 'Linie einziehen',
  tray: { line: 'Linien frei', train: 'Zug', wagon: 'Wagen', up: 'Ausbau' },
  reward: {
    line: ['Neue Linie', 'Ein Weg mehr, mit eigenem Zug'],
    train: ['Neuer Zug', 'Eine Linie bringt öfter Nachschub'],
    wagon: ['Wagen', `Ein Zug lädt ${CONFIG.train.wagon} mehr`],
    up: ['Turm-Ausbau', '60 % mehr Schaden, mehr Vorrat'],
  },
  won: 'Das Tor hält.', lost: 'Das Tor ist gefallen.',
  wonWhy: (gate) => `Alle ${CONFIG.waves.count} Angriffe abgewehrt, ${gate} von ${CONFIG.gate.hp} Leben übrig.`,
  lostWhy: (w) => (w.silent
    ? `Der Feind brach im ${ROAD[w.road]} durch. ${w.silent} von ${w.towers} Türmen dort waren leer.`
    : `Der Feind brach im ${ROAD[w.road]} durch. Dort fehlte Feuerkraft.`),
  held: (n) => `${n} von ${CONFIG.waves.count} Angriffen`,
  again: 'Noch eine Partie',
  error: 'Etwas ist schiefgelaufen. Dein Spielstand ist gesichert.', reload: 'Neu laden',
  rotate: 'Bitte das iPad quer halten.',
};
const ROAD = { nw: 'Nordwesten', ne: 'Nordosten', se: 'Südosten', sw: 'Südwesten' };

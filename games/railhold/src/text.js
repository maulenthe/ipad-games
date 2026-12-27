// Every word of the game in one place (German first). Numbers come from config.js, so they always match the game.
import { CONFIG } from './config.js';

const W = CONFIG.waves, T = CONFIG.towers, E = CONFIG.enemies, Y = CONFIG.yards, G = CONFIG.gate;

/** German numbers: 1.250 · 3,5 · −15. Never NaN, never −0. */
export function num(n, digits = 0) {
  if (!Number.isFinite(n)) return '–';
  const v = Math.abs(n).toFixed(digits), [a, b] = v.split('.');
  return (n < 0 && Number(v) !== 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+$)/g, '.') + (b ? `,${b}` : '');
}
/** A factor as a share: 1.35 → „+35 %“, 0.5 → „−50 %“. */
export const pct = (k) => `${k >= 1 ? '+' : '−'}${num(Math.abs(k - 1) * 100)} %`;
/** Seconds as a clock: 93 → „1:33“. */
export const clock = (sec) => { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const perMin = (every) => num(60 / every);
const minutes = (sec) => num(Math.round(sec / 60));

const ROAD = { nw: 'Nordwesten', ne: 'Nordosten', se: 'Südosten', sw: 'Südwesten' };
const WARE = { bolt: 'Bolzen', shell: 'Granaten' };

export const TEXT = {
  title: 'Railhold',
  tagline: `Setz Türme, zieh Gleise, hol Gold. Halte das Tor gegen ${W.count} Angriffe.`,
  play: 'Spielen', resume: 'Weiterspielen', fresh: 'Neue Partie', manual: 'So spielst du',
  version: `Version ${CONFIG.version}`,
  saved: (s) => `Gespeichert: Angriff ${Math.min(W.count, s.wave + 1)} von ${W.count}`,
  dropped: 'Der Spielstand war beschädigt. Du beginnst eine neue Partie.',

  // Head of the screen
  attack: (n) => `Angriff ${n} von ${W.count}`,
  inTime: (sec) => `in ${clock(sec)}`,
  lastAttack: 'Letzter Angriff läuft',
  gold: 'Gold', free: (n) => `${n} frei`, plus: (n) => `+${num(Math.round(n))}`,
  pause: 'Pause', speed: 'Tempo', times: (n) => `${n}×`, twice: '2×',
  buy: { bolt: 'Bolzenturm', shell: 'Granatturm', line: 'Linie', train: 'Zug', wagon: 'Wagen' },

  // Pause menu and questions
  menu: { title: 'Pause', go: 'Weiter', restart: 'Neu starten', intro: 'Einführung', manual: 'So spielst du', home: 'Zum Titel' },
  ask: {
    restart: ['Neu starten?', 'Die laufende Partie endet.', 'Neu starten'],
    intro: ['Einführung starten?', 'Die laufende Partie endet.', 'Einführung starten'],
    fresh: ['Neue Partie?', 'Die gespeicherte Partie endet.', 'Neue Partie'],
    back: 'Zurück',
  },

  // The intro: one sentence per step
  guide: {
    goal: `Das ist dein Tor: Halte es gegen ${W.count} Angriffe.`,
    tower: 'Zieh den Turm aus der Leiste auf den Hügel.',
    line: 'Zieh mit dem Finger vom gelben Depot zum Turm.',
    fire: 'Der Zug bringt Bolzen: Nur ein Turm mit Vorrat schießt.',
    mill: 'Zieh vom Depot zur Mühle: Der Zug holt dort Gold.',
    gold: 'Der Zug bringt Gold heim: Spar auf den zweiten Turm.',
    buy: 'Kauf einen zweiten Turm: Zieh ihn an den Weg mit dem Pfeil.',
    link: 'Zieh das Ende der Linie weiter zum neuen Turm.',
    foe: 'Der Pfeil zeigt, wo der nächste Angriff kommt und wie stark er ist.',
    raid: 'Was nah am Weg steht, zündet der Feind an, bis ein Zug dort hält.',
    end: `Fällt das Tor auf 0, hast du verloren; nach ${W.count} Angriffen gewinnst du.`,
  },
  skip: 'Überspringen',
  // One line when something new shows up
  tips: {
    raid: 'Es brennt: Ein Zug, der dort hält, löscht und baut wieder auf.',
    hungry: 'Ein Turm ist leer: Zieh einen Zug oder Wagen auf seine Linie.',
    up: 'Tipp einen Turm an: Ein Ausbau macht ihn stärker.',
    brute: 'Neu: Der Gehörnte hält viel aus. Bau deine Türme aus.',
    shell: 'Neu: Granaten treffen viele Feinde auf einmal. Zieh eine Linie vom roten Depot.',
    swarm: 'Neu: Schwärmer sind klein, schnell und viele. Granaten helfen.',
  },
  reward: 'Ruhe im Tal: Wähl eine von zwei Änderungen.',

  // Reasons and short answers
  noLine: `Mehr als ${CONFIG.line.max} Linien gehen nicht`,
  noGold: (n) => `Es fehlen ${num(n)} Gold`,
  noFit: 'Zieh ihn auf eine Linie',
  noTrain: `Mehr als ${CONFIG.train.maxTrains} Züge fahren hier nicht`,
  noWagon: `Jeder Zug zieht höchstens ${CONFIG.train.maxWagons} Wagen`,
  noShell: 'Granattürme gibt es, sobald das rote Depot öffnet',
  lineFrom: 'Eine Linie beginnt am Depot: Zieh von dort los',
  firstLine: 'Die erste Linie führt zum Turm',
  why: { water: 'Zu nass für einen Turm', wood: 'Hier steht Wald', road: 'Der Weg bleibt frei', full: 'Hier ist kein Platz', far: 'Zu weit vom Weg: Er trifft nichts' },

  // Labels above the finger
  shots: (n) => `${num(n)} Schüsse je Feind`,
  onHill: `Hügel: ${pct(T.hill)} Reichweite`,
  atRoad: `Am Weg: ${pct(T.near)} Schüsse, Feind greift an`,
  perTower: (ware) => `${WARE[ware]} je Turm`,
  perMinute: (n) => `${num(n)}/min`,
  change: (a, b) => `${num(a)} → ${num(b)}/min`,
  cost: (n) => `−${num(n)} Gold`,
  newLine: 'Neue Linie',

  // A tapped tower or line
  tower: (t) => `${TEXT.buy[t.ware]} · Stufe ${t.level} von ${T.maxLevel}`,
  damage: 'Schaden', range: 'Reichweite', stock: 'Vorrat',
  up: 'Ausbauen', sell: 'Verkaufen', full: 'Voll ausgebaut',
  remove: 'Linie einziehen',

  // Special choice: name and one line
  special: {
    gold: ['Goldader', `Neue Mine im Südwesten: ${num(Y.gold.value / Y.mill.value, 1)}-mal so viel Gold wie die Mühle, aber am Weg`],
    marsh: ['Weg fluten', `Im Südosten watet der Feind nur noch mit ${num(CONFIG.marsh.slow * 100)} % Tempo`],
    clear: ['Wald roden', `Zwei Hügel nah am Tor werden frei: ${pct(T.hill)} Reichweite`],
    depot: ['Zweites Depot', `Bolzen-Depot im Osten mit ${CONFIG.depot2.lines} Linie und ${CONFIG.depot2.trains} Zügen`],
  },

  // End of a game
  won: 'Das Tor hält.', lost: 'Das Tor ist gefallen.',
  wonWhy: (s) => `Alle ${W.count} Angriffe abgewehrt, ${s.gate} von ${G.hp} Leben übrig.`,
  lostWhy: (w) => `Der Feind brach im ${ROAD[w.road]} durch. ${!w.towers ? 'Dort stand kein Turm.' : w.down ? `${w.down} von ${w.towers} Türmen dort brannten.` : w.silent ? `${w.silent} von ${w.towers} Türmen dort waren leer.` : 'Den Türmen dort fehlte Kraft.'}`,
  advice: (w) => (!w.towers ? 'Rat: Der Pfeil zeigt vor jedem Angriff die Seite. Stell dort rechtzeitig einen Turm hin.'
    : w.down ? 'Rat: Stell Türme auf Hügel oder weiter vom Weg weg, oder schick öfter einen Zug vorbei.'
      : w.silent ? 'Rat: Gib der Linie einen zweiten Zug oder weniger Halte, dann reicht der Vorrat.'
        : 'Rat: Bau die Türme dort aus oder stell einen zweiten dazu.'),
  stats: (s) => [[`${Math.max(0, Math.min(W.count, s.phase === 'won' ? s.wave : s.wave - 1))} von ${W.count}`, 'Angriffe gehalten'], [num(s.stats.kills), 'Feinde besiegt'], [num(Math.round(s.stats.earned)), 'Gold geholt']],
  again: 'Noch eine Partie', home: 'Zum Titel',

  errorTitle: 'Etwas ist schiefgelaufen.',
  error: 'Dein Spielstand ist gesichert. Tipp auf Weiter, dann geht die Partie dort weiter.',
  errorDropped: 'Die Partie ließ sich nicht retten. Du beginnst eine neue.',
  reload: 'Weiter',
  rotate: 'Dreh das Gerät ins Querformat.',

  // "So spielst du": five cards, then the lookup. Every number is read from config.js.
  cards: [
    { id: 'goal', title: 'Dein Ziel', text: `Feinde ziehen über vier Wege zum Tor. Halte es ${W.count} Angriffe lang, das dauert etwa ${minutes(W.first + W.every * W.count)} Minuten. Jeder Feind, der ankommt, kostet Leben. Bei 0 von ${G.hp} ist die Partie verloren.` },
    { id: 'touch', title: 'So steuerst du', text: 'Zieh einen Turm aus der Leiste auf die Karte. Zieh mit dem Finger vom Depot zum Turm: Das ist eine Linie. Ihr Zug bringt dem Turm Vorrat. Tipp eine Linie an, um sie einzuziehen. Umlegen kostet nichts.' },
    { id: 'gold', title: 'Gold und Ausbau', text: `Häng Mühle, Sägewerk oder Mine an eine Linie: Der Zug bringt Gold heim. Jeder Halt teilt den Zug. Mehr Halte bringen mehr Gold, aber jeder Turm bekommt weniger. Gold kauft Türme, Linien, Züge, Wagen und Ausbau. Ab dem zweiten Angriff zahlt die Stadt je ${num(W.pay)} Gold.` },
    { id: 'danger', title: 'Die Gefahr', text: `Der Pfeil am Weg zeigt, wo der nächste Angriff kommt und wie viele Feinde. Ein leerer Turm schweigt. Was nah am Weg steht, zündet der Feind an. Es ruht, bis ein Zug vorbeikommt. Nach jedem ${num(CONFIG.special.every)}. Angriff wählst du eine Änderung im Tal.` },
    { id: 'tips', title: 'Drei Tipps', list: [`Auf dem Hügel reicht ein Turm ${num((T.hill - 1) * 100)} % weiter.`, 'Kurze Linien liefern schneller als lange.', 'Zieh einen Zug oder Wagen auf die Linie, deren Türme leer laufen.'] },
  ],
  next: 'Weiter', lookup: 'Nachschlagen', close: 'Schließen', cardOf: (i, n) => `${i} von ${n}`,
  tabs: { things: 'Bauen', places: 'Im Tal', foes: 'Feinde', signs: 'Zeichen' },
  look: {
    things: [
      ['bolt', 'Bolzenturm', `Schießt ${num(T.bolt.rate, 1)}-mal je Sekunde auf einen Feind. Schaden ${num(T.bolt.damage)}, Vorrat ${num(T.bolt.stock)} Bolzen. Ab ${num(T.bolt.price)} Gold.`],
      ['shell', 'Granatturm', `Trifft alle Feinde im Umkreis. Schaden ${num(T.shell.damage)}, Vorrat ${num(T.shell.stock)} Granaten. Ab ${num(T.shell.price)} Gold, sobald das rote Depot öffnet (nach ${minutes(CONFIG.shellAt)} Minuten).`],
      ['line', 'Linie', `Führt vom Depot über Türme und Ertragsorte. Die ersten ${num(CONFIG.line.start)} sind frei, die nächste kostet ${num(CONFIG.line.price)} Gold. Umlegen und Einziehen sind kostenlos.`],
      ['train', 'Zug', `Ein zweiter Zug auf der Linie verdoppelt, was ankommt. Ab ${num(CONFIG.train.price)} Gold. Zieh ihn auf eine Linie.`],
      ['wagon', 'Wagen', `Ein Wagen trägt ${num(CONFIG.train.wagon)} Stück mehr, höchstens ${num(CONFIG.train.maxWagons)} je Zug. Ab ${num(CONFIG.wagon.price)} Gold.`],
      ['up', 'Ausbau', `Tipp einen Turm an. Jede der zwei Stufen: Schaden ${pct(T.up.damage)}, Reichweite ${pct(T.up.range)}, Vorrat ${pct(T.up.stock)}. Preis ${num(T.up.price[0])} und ${num(T.up.price[1])} Gold. Verkaufen gibt ${num(T.refund * 100)} % zurück.`],
    ],
    places: [
      ['gate', 'Tor', `Dein Ziel und das Ziel des Feindes. ${num(G.hp)} Leben. Die Zahl am Tor zeigt, wie viele übrig sind.`],
      ['depotbolt', 'Depot', 'Hier beginnt jede Linie. Züge laden Vorrat und bringen Gold heim. Gelb liefert Bolzen, Rot liefert Granaten.'],
      ['ymill', 'Mühle', `Füllt einen Sack alle ${num(Y.mill.every, 1)} Sekunden: bis zu ${perMin(Y.mill.every / Y.mill.value)} Gold je Minute. Liegt sicher.`],
      ['ysaw', 'Sägewerk', `Bis zu ${perMin(Y.saw.every / Y.saw.value)} Gold je Minute. Weit vom Depot.`],
      ['ymine', 'Mine', `Bis zu ${perMin(Y.mine.every / Y.mine.value)} Gold je Minute. Liegt am Weg: Der Feind zündet sie an.`],
      ['hill', 'Hügel', `Ein Turm auf dem Hügel reicht ${num((T.hill - 1) * 100)} % weiter.`],
      ['road', 'Am Weg', `Ein Turm direkt am Weg schießt ${num((T.near - 1) * 100)} % öfter. Der Feind greift ihn an.`],
      ['wood', 'Wald und Wasser', 'Hier steht kein Turm. Gleise führen hindurch.'],
    ],
    foes: [
      ['runner', 'Läufer', `Leben ${num(E.runner.hp)}, Tempo ${num(E.runner.speed)}. Kostet das Tor ${num(E.runner.hurt)} Leben. Bringt ${num(E.runner.gold)} Gold.`],
      ['swarm', 'Schwärmer', `Leben ${num(E.swarm.hp)}, Tempo ${num(E.swarm.speed)}. Klein und viele, ab Angriff 10. Bringt ${num(E.swarm.gold)} Gold.`],
      ['brute', 'Gehörnter', `Leben ${num(E.brute.hp)}, Tempo ${num(E.brute.speed)}. Jeder Treffer wirkt ${num(E.brute.armor)} schwächer. Kostet das Tor ${num(E.brute.hurt)} Leben. Ab Angriff 4. Bringt ${num(E.brute.gold)} Gold.`],
    ],
    signs: [
      ['arrow', 'Pfeil am Weg', `Von dort kommt der nächste Angriff. Die Zahl nennt die Feinde, der Ring füllt sich bis zum Angriff. Ab Angriff 7 kommen sie über mehrere Wege.`],
      ['fill', 'Füllung im Sockel', 'So viel Vorrat hat der Turm. Leer und grau: Er schießt nicht.'],
      ['call', 'Ruf-Blase', `Der Turm hat weniger als ${num(T.warn * 100)} % Vorrat.`],
      ['fire', 'Feuer', 'Geplündert oder zerstört. Ein Zug, der dort hält, baut es wieder auf.'],
      ['sack', 'Sack', 'Gold. Säcke vor einem Ertragsort warten auf den Zug.'],
      ['fork', 'Raute in der Leiste oben', `Nach diesem Angriff wählst du eine von zwei Änderungen im Tal.`],
      ['handle', 'Punkt am Ende einer Linie', 'Zieh ihn weiter, um die Linie zu verlängern.'],
      ['speed', 'Tempo', 'Oben rechts. Ein Tipp wechselt zwischen einfachem und doppeltem Tempo.'],
      ['pause', 'Pause', 'Oben rechts. Das Spiel steht still, das Menü geht auf.'],
    ],
  },
};

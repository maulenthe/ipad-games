// Every word of the game in one place (German first). Numbers come from config.js, so they always match the game.
import { CONFIG } from './config.js';

const W = CONFIG.waves, T = CONFIG.towers, E = CONFIG.enemies, Y = CONFIG.yards, G = CONFIG.gate;
/** Life of the enemies of the last attack against those of the first (the same formula as sim/waves.js `toughness`). */
const LAST = 1 + (W.count - 1) * W.hpGrow + Math.max(0, W.count - 6) ** 2 * W.hpLate;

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
  pause: 'Pause', speed: 'Tempo', times: (n) => `Tempo ${n}×`, twice: '2×',
  foeLife: 'Leben eines Läufers im nächsten Angriff',
  cancelHere: 'Hier loslassen: abbrechen',
  buy: { bolt: 'Bolzenturm', shell: 'Granatturm', line: 'Linie', train: 'Zug', wagon: 'Wagen' },

  // Pause menu and questions
  menu: { title: 'Pause', go: 'Weiter', restart: 'Neu starten', intro: 'Einführung neu spielen', manual: 'So spielst du: Anleitung lesen', home: 'Zum Titel' },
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
    line: 'Der Turm ruft nach Bolzen: Zieh vom gelben Depot zu ihm.',
    fire: 'Die Linie bringt ihren Zug mit: Er füllt den Turm, der Turm schießt.',
    loot: 'Jeder besiegte Feind bringt Gold.',
    foe: 'Die schwarze Marke zeigt, wo der nächste Angriff kommt und wie viele.',
    mill: 'Zieh vom Depot zur Mühle: Der Zug holt dort Gold.',
    gold: 'Der Zug bringt das Gold heim.',
    buy: 'Zweiter Turm: Zieh ihn auf den Hügel an einem anderen Weg.',
    link: 'Zieh vom ersten Turm weiter zum neuen: Die Linie wird länger.',
    raid: 'Was nah am Weg steht, zündet der Feind an, bis ein Zug dort hält.',
    end: `Fällt das Tor auf 0, hast du verloren; nach ${W.count} Angriffen gewinnst du.`,
  },
  skip: 'Überspringen',
  // One line when something new shows up
  tips: {
    raid: 'Es brennt: Ein Zug, der dort hält, löscht und baut wieder auf.',
    hungry: 'Ein Turm ist leer: Zieh einen Zug oder Wagen auf seine Linie.',
    tough: 'Die Feinde werden mit jedem Angriff zäher: Oben steht das Leben eines Läufers.',
    up: 'Tipp einen Turm an: Ein Ausbau macht ihn stärker.',
    rich: 'Viel Gold übrig: Tipp diesen Turm an und bau ihn aus.',
    brute: 'Im nächsten Angriff kommt ein Gehörnter: Er hält viel aus. Bau Türme aus.',
    roads: 'Der nächste Angriff kommt über zwei Wege zugleich: Sieh auf die Marken.',
    shell: 'Neu: Granaten treffen viele Feinde auf einmal. Zieh eine Linie vom roten Depot.',
    swarm: 'Im nächsten Angriff kommen Schwärmer: klein, schnell und viele. Granaten helfen.',
    three: 'Ab jetzt kommen sie über drei Wege zugleich.',
    last: 'Der letzte Angriff kommt über alle vier Wege.',
  },
  // After a breakthrough: where and why. After an attack: where the gold came from.
  breach: (w) => `Durchbruch im ${ROAD[w.road]}: ${!w.towers ? 'Dort steht kein Turm.' : w.down ? 'Türme dort brennen.' : w.silent ? 'Türme dort sind leer.' : 'Die Türme dort sind zu schwach: Bau sie aus.'}`,
  round: (r) => `Angriff ${r.n} vorbei: ${num(r.town)} Gold von der Stadt, ${num(Math.round(r.foes))} für Feinde, ${num(Math.round(r.trains))} mit Zügen.`,
  reward: 'Ruhe im Tal: Tipp eine Änderung an, dann auf „Nehmen“.', take: 'Nehmen',

  // Reasons and short answers
  noLine: `Mehr als ${CONFIG.line.max} Linien gehen nicht`,
  noGold: (n) => `Es fehlen ${num(n)} Gold`,
  noFit: 'Zieh ihn auf eine Linie',
  noTrain: `Mehr als ${CONFIG.train.maxTrains} Züge fahren hier nicht`,
  noWagon: `Jeder Zug zieht höchstens ${CONFIG.train.maxWagons} Wagen`,
  noShell: 'Granattürme gibt es, sobald das rote Depot öffnet',
  lineFrom: 'Eine Linie beginnt am Depot: Zieh von dort los',
  firstLine: 'Die erste Linie führt zum Turm',
  why: { water: 'Zu nass für einen Turm', wood: 'Hier steht Wald', road: 'Der Weg bleibt frei', full: 'Hier ist kein Platz', later: 'Frei halten: Hier kann später etwas entstehen', far: 'Zu weit vom Weg: Er trifft nichts' },
  taken: 'Hängt schon an einer anderen Linie',
  wrongWare: (t) => (t.id[0] === 'd' ? `Dieses Depot liefert ${WARE[t.ware]}` : `Dieser Turm braucht ${WARE[t.ware]}`),
  oneDepot: 'Eine Linie hat nur ein Depot', notEnd: 'Zieh zum letzten Halt dieser Linie',
  loses: (id) => (id[0] === 't' ? 'Turm verliert Anschluss' : 'Ertragsort verliert Anschluss'),

  // Labels above the finger
  shots: (n) => `Schießt ${num(n)}-mal auf jeden Läufer`,
  onHill: `Hügel: ${num((T.hill - 1) * 100)} % mehr Reichweite`,
  atRoad: `Am Weg: schießt ${num((T.near - 1) * 100)} % schneller, Feind greift an`,
  joins: 'Am Gleis: hängt sofort an der Linie',
  joinsNot: 'Noch ohne Linie',
  perTower: (ware) => `${WARE[ware]} je Turm`,
  perMinute: (n) => `${num(n)}/min`,
  change: (a, b) => `${num(a)} → ${num(b)}/min`,
  cost: (n, next, what) => { const then = what === 'line' ? 'nächste' : 'nächster'; return n ? `−${num(n)} Gold, ${then}: ${num(next)}` : next ? `frei, ${then}: ${num(next)} Gold` : 'frei'; },
  priceOf: { line: 'Neue Linie mit Zug', train: 'Zug', wagon: 'Wagen' },
  halts: 'Halte', fromTo: (a, b) => `${num(a)} → ${num(b)}`,

  // A tapped tower or line
  tower: (t) => `${TEXT.buy[t.ware]} · Stufe ${t.level} von ${T.maxLevel}`,
  damage: 'Schaden', range: 'Reichweite', stock: 'Vorrat',
  up: 'Ausbauen', sell: 'Verkaufen', sellSure: 'Wirklich verkaufen?', full: 'Voll ausgebaut',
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
  advice: (w) => (!w.towers ? 'Rat: Die schwarze Marke zeigt vor jedem Angriff die Seite. Stell dort rechtzeitig einen Turm hin.'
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
    { id: 'touch', title: 'So steuerst du', text: 'Zieh einen Turm aus der Leiste auf die Karte. Zieh mit dem Finger vom Depot zum Turm: Das ist eine Linie mit ihrem Zug. Zieh vom letzten Halt weiter, um sie zu verlängern. Ein Turm direkt am Gleis hängt sofort an der Linie. Lass auf der Leiste los, um abzubrechen. Tipp eine Linie an, um sie einzuziehen.' },
    { id: 'gold', title: 'Gold und Ausbau', text: `Häng Mühle, Sägewerk oder Mine an eine Linie: Der Zug bringt Gold heim. Jeder Ertragsort hängt an nur einer Linie. Jeder Halt teilt den Zug: mehr Gold, aber weniger für jeden Turm. Besiegte Feinde bringen Gold, und ab dem zweiten Angriff zahlt die Stadt je ${num(W.pay)} Gold. Jeder Kauf macht den nächsten teurer.` },
    { id: 'danger', title: 'Die Gefahr', text: `Die schwarze Marke am Weg zeigt, wo der nächste Angriff kommt und wie viele Feinde. Sie werden mit jedem Angriff zäher. Ein leerer Turm schweigt. Was nah am Weg steht, zündet der Feind an. Es ruht, bis ein Zug vorbeikommt. Nach jedem ${num(CONFIG.special.every)}. Angriff wählst du eine Änderung im Tal.` },
    { id: 'tips', title: 'Drei Tipps', list: [`Auf dem Hügel reicht ein Turm ${num((T.hill - 1) * 100)} % weiter.`, 'Kurze Linien liefern schneller als lange.', 'Zieh einen Zug oder Wagen auf die Linie, deren Türme leer laufen.'] },
  ],
  next: 'Weiter', lookup: 'Nachschlagen', close: 'Schließen', cardOf: (i, n) => `${i} von ${n}`,
  tabs: { things: 'Bauen', places: 'Im Tal', foes: 'Feinde', signs: 'Zeichen' },
  look: {
    things: [
      ['bolt', 'Bolzenturm', `Schießt ${num(T.bolt.rate, 1)}-mal je Sekunde auf einen Feind. Schaden ${num(T.bolt.damage)}, Vorrat ${num(T.bolt.stock)} Bolzen. Kostet ${num(T.bolt.price)} Gold und ${num(T.grow)} mehr für jeden Turm, der schon steht.`],
      ['shell', 'Granatturm', `Trifft alle Feinde im Umkreis. Schaden ${num(T.shell.damage)}, Vorrat ${num(T.shell.stock)} Granaten. Kostet ${num(T.shell.price)} Gold und ${num(T.grow)} mehr für jeden Turm, der schon steht. Zu haben, sobald das rote Depot öffnet (nach ${minutes(CONFIG.shellAt)} Minuten).`],
      ['line', 'Linie', `Führt vom Depot über Türme und Ertragsorte und bringt ihren ersten Zug mit. Die ersten ${num(CONFIG.line.start)} sind frei, dann ${num(CONFIG.line.price)} Gold und jedes Mal ${num(CONFIG.line.grow)} mehr. Verlängern: vom letzten Halt weiterziehen. Halt lösen: das Gleis daneben auf ihn ziehen. Beides kostet nichts.`],
      ['train', 'Zug', `Zieh ihn auf eine Linie: Über dem Finger steht vorher, was er dort bringt. ${num(CONFIG.train.price)} Gold, jeder weitere ${num(CONFIG.train.grow)} mehr. Höchstens ${num(CONFIG.train.maxTrains)} je Linie.`],
      ['wagon', 'Wagen', `Ein Wagen trägt ${num(CONFIG.train.wagon)} Stück mehr, höchstens ${num(CONFIG.train.maxWagons)} je Zug. ${num(CONFIG.wagon.price)} Gold, jeder weitere ${num(CONFIG.wagon.grow)} mehr.`],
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
      ['runner', 'Läufer', `Leben ${num(E.runner.hp)} im ersten Angriff, im letzten ${num(Math.round(E.runner.hp * LAST))}. In deiner ersten Partie bis Angriff ${CONFIG.guide.ease.until} ${num((1 - CONFIG.guide.ease.hp) * 100)} % weniger. Tempo ${num(E.runner.speed)}. Kostet das Tor ${num(E.runner.hurt)} Leben. Bringt ${num(E.runner.gold)} Gold.`],
      ['swarm', 'Schwärmer', `Leben ${num(E.swarm.hp / E.runner.hp * 100)} % eines Läufers, Tempo ${num(E.swarm.speed)}. Klein und viele, ab Angriff 10. Kostet das Tor ${num(E.swarm.hurt)} Leben. Bringt ${num(E.swarm.gold)} Gold.`],
      ['brute', 'Gehörnter', `${num(E.brute.hp / E.runner.hp)}-mal so viel Leben wie ein Läufer, Tempo ${num(E.brute.speed)}. Jeder Treffer wirkt ${num(E.brute.armor)} schwächer. Kostet das Tor ${num(E.brute.hurt)} Leben. Ab Angriff 4. Bringt ${num(E.brute.gold)} Gold.`],
    ],
    signs: [
      ['arrow', 'Schwarze Marke am Weg', `Von dort kommt der nächste Angriff. Die Zahl nennt die Feinde, darunter stehen Gehörnte und Schwärmer. Der Ring füllt sich bis zum Angriff. Ab Angriff 7 kommen sie über mehrere Wege.`],
      ['fill', 'Füllung im Sockel', 'So viel Vorrat hat der Turm. Leer und grau: Er schießt nicht.'],
      ['call', 'Ruf-Blase', `Der Turm hat weniger als ${num(T.warn * 100)} % Vorrat.`],
      ['fire', 'Feuer', 'Geplündert oder zerstört. Ein Zug, der dort hält, baut es wieder auf.'],
      ['sack', 'Sack', 'Gold. Säcke vor einem Ertragsort warten auf den Zug.'],
      ['fork', 'Raute in der Leiste oben', `Nach diesem Angriff wählst du eine von zwei Änderungen im Tal.`],
      ['life', 'Zahl neben dem kleinen Feind, oben', `So viel Leben hat ein Läufer im nächsten Angriff. Vergleich sie mit dem Schaden deiner Türme.`],
      ['speed', 'Tempo', 'Oben rechts. Ein Tipp wechselt zwischen einfachem und doppeltem Tempo.'],
      ['pause', 'Pause', 'Oben rechts. Das Spiel steht still, das Menü geht auf.'],
    ],
  },
};

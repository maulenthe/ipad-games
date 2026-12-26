// Every word the player reads, in one place (German). A second language is a second table of the same shape.
// Numbers never stand in a sentence by hand: they come from CONFIG, so the text always fits the game.
import { CONFIG } from './config.js';

const C = CONFIG;
const A = C.airport;
const P = C.planes;
const de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });

/** A number as the player reads it: 1.250 · 3,5 · −15 (never "-0"). */
export const num = (n) => de.format(n || 0).replace('-', '−');
/** Money: whole thousand euros, always with its unit. */
export const money = (n) => `${num(Math.round(n))}\u00a0Tsd.\u00a0€`;
/** Profit of a route: always with its sign. */
export const profit = (n) => `${n > 0 ? '+' : ''}${money(n)}`;
/** A share of a ring in whole per cent, rounded down: 29,9 % never reads as 30 %. */
export const percent = (share) => `${Math.floor(share * 100 + 1e-9)}\u00a0%`;

const seats = (type) => `${P[type].seats} Plätze`;
const pace = (type) => P[type].kmPerSec / P.prop.kmPerSec;
const levelNo = (test) => C.levels.findIndex(test) + 1;
const half = (share) => (share === 0.5 ? 'Halbe Zeit am Boden' : `${num(Math.round((1 - share) * 100))}\u00a0% weniger Zeit am Boden`);
const planeFact = { prop: seats('prop'), jet: `${seats('jet')}, ${pace('jet') === 2 ? 'doppelt' : `${num(pace('jet'))}-mal`} so schnell`, jumbo: `${seats('jumbo')}, langes Einsteigen` };

export const TEXT = {
  title: 'Hub Tycoon',
  lead: 'Verbinde Städte, bevor ihre Flughäfen überlaufen.',
  // Buttons: a verb, or the place they lead to.
  play: 'Losfliegen', resume: 'Weiter', back: 'Zurück', close: 'Schließen', next: 'Weiter', again: 'Nochmal',
  career: 'Dein Flughafen', manual: 'So spielst du', restart: 'Neu starten', intro: 'Einführung', toTitle: 'Zum Titel',
  skip: 'Einführung überspringen', version: (v) => `Version ${v}`,
  pause: 'Pause', speed: 'Tempo', menu: 'Menü', rate: (n) => `${n}×`,
  rotate: 'Dreh dein Gerät ins Querformat.',
  closeRoute: 'Route schließen', parkHere: 'Hier parken',

  city: {
    LON: 'London', PAR: 'Paris', BER: 'Berlin', AMS: 'Amsterdam', MUC: 'München', CPH: 'Kopenhagen', WAW: 'Warschau', DUB: 'Dublin',
    ZRH: 'Zürich', VIE: 'Wien', ROM: 'Rom', BCN: 'Barcelona', MAD: 'Madrid', LIS: 'Lissabon', ATH: 'Athen', IST: 'Istanbul',
  },
  plane: {
    prop: { name: 'Propeller', fact: planeFact.prop },
    jet: { name: 'Jet', fact: planeFact.jet },
    jumbo: { name: 'Jumbo', fact: planeFact.jumbo },
  },
  planeFree: (name) => `${name}, frei`,
  perk: {
    prop: { title: 'Propeller', text: planeFact.prop },
    prop2: { title: 'Zwei Propeller', text: `je ${seats('prop')}` },
    jet: { title: 'Jet', text: planeFact.jet },
    jumbo: { title: 'Jumbo', text: planeFact.jumbo },
    hall: { title: 'Größere Hallen', text: `+${C.perks.hall.hall} Plätze in jeder Halle` },
    crew: { title: 'Schnelle Crews', text: half(C.perks.crew.ground) },
    cash: { title: 'Prämie', text: `+${money(C.perks.cash.cash)}` },
  },
  build: {
    terminal: { name: 'Terminal', text: `+${C.build.terminal.hall} Plätze`, gain: (from, to) => `${from} → ${to} Plätze` },
    runway: { name: 'Zweite Bahn', text: half(C.build.runway.ground), gain: () => half(C.build.runway.ground) },
  },
  built: 'Gebaut', lacks: (n) => `Es fehlen ${money(n)}`,
  popSeats: (n) => `+${n} Plätze`,

  level: {
    intro: 'Einführung', scenario: 'Erste Linien', network: 'Messezeit', alpine: 'Jetzt zählt die Kasse',
    transatlantic: 'Sommer am Mittelmeer', hub: 'Dein Drehkreuz', europe: 'Quer durch Europa',
  },
  rush: { network: 'Messe', alpine: 'Skiferien', transatlantic: 'Sommerferien', hub: 'Kongress', europe: 'Reisewelle' },
  levelName: (n, title) => `Level ${n}: ${title}`,
  goal: (n) => `Bringe ${num(n)} Reisende ans Ziel.`,
  goalOf: (n) => ` von ${num(n)} Reisenden`,
  goalCount: (done, goal) => `${num(done)} von ${num(goal)} Reisenden`,
  days: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
  starsLabel: (n) => `${n} von 3 Sternen`,
  cashLabel: 'Kasse',

  // Why something does not work (codes of src/sim/actions.js).
  no: {
    ends: 'Zieh von Flughafen zu Flughafen.',
    exists: 'Diese Route gibt es schon.',
    maxRoutes: (n) => `Mehr als ${n} Routen gehen nicht: Tippe eine an und schließe sie.`,
    gone: 'Diese Route gibt es nicht mehr.',
    cannot: 'Das geht gerade nicht.',
    here: 'Es fliegt schon hier.',
    parked: 'Es steht schon unten.',
    notHere: 'Das gibt es in diesem Level nicht.',
    short: (n) => `Es fehlen ${money(n)}.`,
    built: 'Das ist schon fertig ausgebaut.',
    pick: 'Wähle eine der beiden Karten.',
    over: 'Das Level ist vorbei.',
    choose: 'Wähle zuerst deine Belohnung.',
    unknown: 'Das geht nicht.',
  },
  // A sentence for a moment.
  say: {
    bought: 'Dein neues Flugzeug steht unten: Zieh es auf eine Route.',
    noPlane: 'Kein Flugzeug frei: Zieh eins von einer anderen Route hierher.',
    tapPlane: 'Tippe jetzt auf eine Route.',
    tapCity: (name) => `Zieh von ${name} zu einem anderen Flughafen.`,
    newCity: (name) => `${name} ist neu: Zieh eine Route dorthin.`,
    start: (title, goal) => `${title}: Bringe ${num(goal)} Reisende ans Ziel.`,
  },

  // Guided first flight: one sentence at a time, at the thing itself. `again` = said after a while without the move.
  guide: {
    goal: (n) => `Die Zeichen sind Reisende: Bringe ${num(n)} an ihr Ziel.`,
    route: (a, b) => `Zieh mit dem Finger von ${a} nach ${b}.`,
    routeAgain: (a, b) => `Leg den Finger auf ${a} und zieh ihn bis ${b}.`,
    fly: 'Dein Flugzeug fliegt von selbst hin und zurück.',
    shape: 'Jedes Zeichen ist ein Reisender: Die Form zeigt sein Ziel.',
    city: (name) => `${name} ist neu: Zieh eine Route dorthin.`,
    cityAgain: (from, name) => `Leg den Finger auf ${from} und zieh ihn bis ${name}.`,
    park: 'Unten steht ein freies Flugzeug: Zieh es auf eine Route.',
    parkAgain: 'Leg den Finger auf das Flugzeug unten und zieh es auf eine Linie.',
    empty: 'Die gestrichelte Route hat kein Flugzeug: Zieh eins herüber.',
    emptyAgain: 'Leg den Finger auf ein Flugzeug und zieh es auf die gestrichelte Linie.',
    ring: (name) => `${name} ist zu voll: Zieh ein Flugzeug auf diese Route.`,
    ringAgain: (name) => `Leg den Finger auf ein Flugzeug und zieh es auf die Route bei ${name}.`,
    lose: 'Läuft ein roter Ring ganz herum, ist das Level verloren.',
    win: (n) => `Sind ${num(n)} Reisende am Ziel, hast du gewonnen.`,
  },
  // Said once, the first time it matters.
  tips: {
    rush: (name, city) => `Fahne „${name}“: In ${city} wird es gleich voll.`,
    cash: 'Neu ist die Kasse: Reisende zahlen Tickets, jeder Flug kostet.',
    profit: 'Das Schildchen zeigt, was die Route diese Woche verdient hat.',
    buy: (name) => `Du kannst dir einen ${name} leisten: Tippe unten darauf.`,
    dearer: `Jedes gekaufte Flugzeug macht das nächste ${num(C.priceStep * 100)}\u00a0% teurer.`,
    jumbo: `Neu im Angebot: der Jumbo mit ${P.jumbo.seats} Plätzen.`,
    build: (name) => `Neu: Tippe ${name} an und baue den Flughafen aus.`,
  },

  weekend: { title: 'Wochenende', sub: 'Wähle eine Belohnung.', first: 'Jede Woche gibt es eine Belohnung: Wähle eine.' },

  // End of a level.
  end: {
    won: 'Geschafft',
    peak: (share) => `Vollster Ring: ${percent(share)}`,
    best: `Kein Ring kam über ${percent(C.stars.three)}.`,
    more: (stars) => `Bleibt jeder Ring unter ${percent(stars === 2 ? C.stars.three : C.stars.two)}, gibt es ${stars + 1} Sterne.`,
    lost: (name) => `${name} ist übergelaufen`,
    intro: 'So geht jedes Level: Bring die Reisenden ans Ziel, bevor ein Ring ganz herumläuft.',
    toCareer: 'Weiter',
    advice: {
      noWay: (n, name) => `${n} Reisende hatten keinen Weg nach ${name}: Zieh eine Route dorthin.`,
      noWayOne: (name) => `Ein Reisender hatte keinen Weg nach ${name}: Zieh eine Route dorthin.`,
      parked: 'Unten stand ein freies Flugzeug: Zieh es auf die volle Route.',
      rich: (cash, name) => `Du hattest ${money(cash)} in der Kasse: Kauf einen ${name}, bevor es eng wird.`,
      thin: (name) => `Nach ${name} flog zu wenig: Zieh ein zweites Flugzeug auf diese Route.`,
    },
  },

  // Questions before something is lost.
  ask: {
    restart: { q: 'Neu starten?', sub: 'Dieses Level beginnt von vorn.', yes: 'Neu starten' },
    intro: { q: 'Einführung starten?', sub: 'Das laufende Level geht verloren.', yes: 'Einführung starten' },
    play: { q: 'Anderes Level starten?', sub: 'Das laufende Level geht verloren.', yes: 'Starten' },
  },
  // Something broke.
  error: { title: 'Etwas ist schiefgelaufen', saved: 'Deine Sterne sind gesichert.', dropped: 'Das laufende Level war beschädigt und wurde entfernt. Deine Sterne bleiben.', reload: 'Weiterspielen' },

  // The career: your own airport grows.
  home: {
    title: 'Dein Flughafen',
    stars: (n, all) => `${n} von ${all} Sternen`,
    done: 'Alle Level geschafft: Tippe ein Gebäude an und hol dir die fehlenden Sterne.',
    replay: (n, title, stars) => `Level ${n}: ${title}, ${stars} von 3 Sternen. Nochmal spielen`,
    parts: ['Graspiste', 'Halle', 'Turm', 'Zweite Bahn', 'Terminal', 'Flugsteig', 'Lichter'],
    grown: (part) => `Neu an deinem Flughafen: ${part}`,
  },

  // „So spielst du“: five cards.
  cards: [
    { id: 'goal', title: 'Dein Ziel', lines: ['Reisende warten an den Flughäfen: Bring sie ans Ziel.', 'Die Form eines Reisenden zeigt sein Ziel, die Farbe seine Route.', 'Sind genug Reisende angekommen, ist das Level geschafft.'] },
    { id: 'move', title: 'Steuerung', lines: ['Zieh von Flughafen zu Flughafen: Das ist eine neue Route.', 'Zieh ein Flugzeug auf eine andere Route: Es fliegt dort weiter.', 'Tippe eine Route an, um sie zu schließen. Reisende steigen von selbst um.'] },
    { id: 'money', title: 'Geld und Ausbau', lines: [`Ab Level ${levelNo((l) => l.money !== undefined)}: Reisende zahlen Tickets, jeder Flug kostet. Mit der Kasse kaufst du Flugzeuge.`, `Ab Level ${levelNo((l) => l.build)}: Tippe einen Flughafen an und baue ihn aus.`, `Alle ${C.weekSeconds} Sekunden ist Wochenende: Du wählst eine von zwei Belohnungen.`] },
    { id: 'danger', title: 'Gefahren', lines: [`Eine Halle hat ${A.hall} Plätze. Steht einer mehr da, läuft ein roter Ring.`, `Nach ${A.ringSeconds} Sekunden ist er herum: Das Level ist verloren.`, `Wird die Halle leerer, läuft er ${A.ringSeconds / A.drainSeconds === 2 ? 'doppelt so schnell' : 'schneller'} zurück.`, 'Eine orange Fahne kündigt an, wo es gleich voll wird.'] },
    { id: 'tips', title: 'Drei Tipps', lines: ['Verbinde jede neue Stadt sofort.', 'Lass kein Flugzeug unten stehen.', `Für 3 Sterne darf kein Ring über ${percent(C.stars.three)} kommen.`] },
  ],
  // Lookup: every sign, every city, every aircraft, every extension, every reward.
  tabs: { signs: 'Zeichen', cities: 'Städte', planes: 'Flugzeuge', build: 'Ausbau', perks: 'Belohnungen' },
  howTab: 'Anleitung', lookup: 'Nachschlagen',
  signs: {
    traveller: { name: 'Reisender', what: 'Wartet am Flughafen. Seine Form zeigt sein Ziel, seine Farbe die Route.' },
    noWay: { name: 'Hohles Zeichen', what: 'Dieser Reisende hat keinen Weg: Zieh eine Route.' },
    hall: { name: 'Halle', what: `${A.hall} Plätze in Gruppen zu ${A.group}. Ist der Kreis geschlossen, ist sie voll.` },
    ring: { name: 'Roter Ring', what: `Die Halle ist zu voll. Nach ${A.ringSeconds} Sekunden ist das Level verloren.` },
    tooMany: { name: 'Rote Zahl', what: 'So viele Reisende sind zu viel.' },
    flag: { name: 'Fahne', what: `Kündigt Andrang an: Nach ${C.rush.warnSeconds} Sekunden kommen viele Reisende.` },
    dashed: { name: 'Gestrichelte Route', what: 'Hier fliegt kein Flugzeug. Reisende nehmen sie nicht.' },
    stripe: { name: 'Streifen am Flugzeug', what: 'Je länger der Streifen, desto voller das Flugzeug.' },
    profit: { name: 'Schildchen', what: 'Gewinn der Route in dieser Woche, in Tausend Euro.' },
    week: { name: 'Woche', what: `Dauert ${C.weekSeconds} Sekunden. Am Wochenende wählst du eine Belohnung.` },
    stars: { name: 'Sterne', what: `3 Sterne: kein Ring über ${percent(C.stars.three)}. 2 Sterne: keiner über ${percent(C.stars.two)}.` },
  },
  cityIn: (levels) => `Level ${[].concat(levels).join(', ')}`,
  planeFacts: (type) => `${P[type].seats} Plätze · Tempo ${num(pace(type))}× · ${num(P[type].ground)} s am Boden`,
  planeCost: (type) => `Kostet ab ${money(P[type].price)} · Flug über 1.000 km: ${num(P[type].costPerKm * 1000)}\u00a0Tsd.\u00a0€`,
  ticket: `Ein Reisender zahlt für 1.000 km ${num(C.money.ticketBase + C.money.ticketPerKm * 1000)}\u00a0Tsd.\u00a0€. Jedes gekaufte Flugzeug macht das nächste ${num(C.priceStep * 100)}\u00a0% teurer.`,
  buildFacts: {
    terminal: `+${C.build.terminal.hall} Plätze, nur an diesem Flughafen. Bis zu ${C.build.terminal.max}-mal, ab ${money(C.build.terminal.price)}.`,
    runway: `${half(C.build.runway.ground)}, nur an diesem Flughafen. Ab ${money(C.build.runway.price)}.`,
  },
  buildNote: `Ab Level ${levelNo((l) => l.build)}. Jeder Ausbau macht den nächsten ${num(C.buildStep * 100)}\u00a0% teurer.`,
  perkNote: 'Am Wochenende wählst du eine von zwei.',
};

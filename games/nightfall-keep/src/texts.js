// Every word the player reads, in one place (German). A second language is a second table of the same shape.
// Numbers never stand in a sentence by hand: they come from CONFIG, so the text always fits the game.
import { CONFIG } from './config.js';

const C = CONFIG, N = C.council.nodes, E = C.enemies, K = C.castle, U = C.upgrades;
const de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
/** A number as the player reads it: 1.250 · 3,5 · −15 (never "-0", never NaN). */
export const num = (n) => de.format(Number.isFinite(n) ? n || 0 : 0).replace('-', '−');
/** A share as a whole per cent: 0.35 → "35 %". */
export const pct = (v) => num(Math.round(v * 100)) + '\u00a0%';
const gold = (n) => num(n) + ' Gold';
const many = (n, one, more) => (n === 1 ? one : num(n) + ' ' + more);
const list = (words) => (words.length > 1 ? words.slice(0, -1).join(', ') + ' und ' + words.at(-1) : words[0] ?? '');
const nights = C.campaigns.short.nights;
const WORDS = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const word = (n) => WORDS[n] ?? num(n);
const NTH = ['nullte', 'erste', 'zweite', 'dritte', 'vierte', 'fünfte', 'sechste', 'siebte', 'achte', 'neunte', 'zehnte', 'elfte', 'zwölfte'];
const nth = (n) => NTH[n] ?? num(n) + '.';

const STARS = 'Drei Sterne: Sieg, Burg über halbem Leben, kein Gebäude verloren.';

export const TEXT = {
  title: 'Nightfall Keep',
  claim: 'Baue am Tag deine Burg aus. Halte sie in der Nacht.',
  version: (v) => 'Version ' + v,
  rotate: 'Dreh dein iPad ins Querformat.',
  num, pct, gold, list,

  // --- Buttons ---------------------------------------------------------------------------
  play: 'Spielen', resume: 'Weiterspielen', back: 'Zurück', next: 'Weiter', close: 'Schließen', menu: 'Menü',
  pickMap: 'Karte wählen', manual: 'So spielst du', intro: 'Einführung', restart: 'Neu starten', toTitle: 'Zum Titel',
  pause: 'Pause', pauseStars: (lost) => STARS + (lost ? ` Bisher verloren: ${num(lost)}.` : ' Bisher ging keines verloren.'), pauseSub: (map, night) => map + ' · ' + night,
  skipIntro: 'Einführung überspringen',
  ask: {
    restart: { q: 'Neu starten?', sub: 'Dein Dorf auf dieser Karte geht verloren.', yes: 'Neu starten' },
    newMap: (map) => ({ q: map + ' beginnen?', sub: 'Dein jetziges Dorf geht verloren.', yes: map + ' beginnen' }),
    intro: { q: 'Einführung starten?', sub: 'Dein jetziges Dorf geht verloren.', yes: 'Einführung starten' },
    demolish: (name, refund, squad) => ({ q: name + ' abreißen?', sub: 'Du bekommst ' + gold(refund) + ' zurück.' + (squad ? ' Der Trupp verlässt dein Dorf.' : ''), yes: 'Abreißen', no: 'Behalten' }),
    no: 'Abbrechen',
  },

  // --- Things: names and one sentence of effect ----------------------------------------------
  compass: ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'],
  buildings: {
    house: { name: 'Haus', desc: `Bringt jeden Morgen ${gold(C.buildings.house.income)}.` },
    archer: { name: 'Bogenturm', desc: 'Schießt von selbst auf Gegner in Reichweite.' },
    mage: { name: 'Magierturm', desc: 'Trifft alle Gegner an einer Stelle zugleich.' },
    barracks: { name: 'Kaserne', desc: 'Stellt einen Trupp. Tippe nachts auf eine Mauer: Er läuft hin.' },
    palisade: { name: 'Mauer', desc: 'Hält Gegner im Schussfeld deiner Türme auf. Sie wächst mit der Burg.' },
    farm: { name: 'Hof', desc: `Siedler haben ihn gebaut. Ein Haus daneben bringt ${gold(C.synergies.bonuses.house.amount)} mehr.` },
    lumber: { name: 'Holzfäller', desc: 'Siedler haben ihn am Wald gebaut. Er gehört zum Dorf.' },
    mason: { name: 'Steinmetz', desc: 'Siedler haben ihn an den Felsen gebaut. Er gehört zum Dorf.' },
    mine: { name: 'Mine', desc: 'Siedler haben sie an der Goldader gebaut. Sie gehört zum Dorf.' },
  },
  ringWall: { name: 'Ringmauer', desc: 'Schließt den Weg um deine Mauern. Gegner greifen sie nicht an.' },
  upgrades: {
    house: {
      market: { name: 'Markt', desc: 'Bringt mehr Gold am Morgen.' },
      guild: { name: 'Gilde', desc: `Jeder Ausbau im Dorf kostet ${pct(1 - U.house.guild[0].upgradeFactor)} weniger.` },
    },
    archer: {
      longbow: { name: 'Langbogen', desc: 'Erreicht Gegner früher, auch Flieger.' },
      ballista: { name: 'Ballista', desc: 'Trifft auch Gegner hinter dem Ziel: stark gegen Gruppen.' },
    },
    mage: {
      fire: { name: 'Feuer', desc: 'Getroffene Gegner brennen weiter.' },
      frost: { name: 'Frost', desc: 'Getroffene Gegner laufen langsamer.' },
    },
    barracks: {
      knights: { name: 'Ritter', desc: 'Der Trupp hält viel mehr aus und wird größer.' },
      spears: { name: 'Speerträger', desc: 'Der Trupp trifft härter, besonders Oger und Endgegner.' },
    },
  },
  settlerGrown: { farm: 'Gutshof', lumber: 'Sägewerk', mason: 'Steinmetzhof', mine: 'Tiefe Mine' },
  stages: ['Holzturm', 'Palisadenburg', 'Steinturm', 'Steinburg', 'Festung'],
  walls: ['Holzzaun', 'Palisade', 'Feldsteinmauer', 'Quadermauer', 'Festungsmauer'],
  stageStart: 'Haus, Turm, Mauer',
  unlocks: {
    barracks: { name: 'Kaserne', desc: 'Schicke Trupps an deine Mauern.' },
    stone: { name: 'Mauern aus Stein', desc: `Alle Mauern werden aus Stein und halten ${num(Math.round(K.walls[2].hp / K.walls[1].hp * 10) / 10)}-mal so viel aus.` },
    mage: { name: 'Magierturm', desc: 'Trifft ganze Gruppen auf einmal.' },
    master: { name: 'Gebäude-Stufe 3', desc: 'Gebäude bis Stufe 3. Ihre Treffer sind stark genug für die Rüstung des Endgegners.' },
  },
  troops: 'Trupp',
  enemies: {
    raider: { name: 'Plünderer', plural: 'Plünderer', desc: 'Läuft zur Burg und schlägt auf alles am Weg.' },
    shieldbearer: { name: 'Schildträger', plural: 'Schildträger', night: 'Schildwall',
      desc: `Sein Schild schluckt ${pct(1 - E.shieldbearer.arrowDamageFactor)} von jedem Pfeil.`, answer: 'Magiertürme treffen ihn härter.' },
    wolf: { name: 'Wolf', plural: 'Wölfe', night: 'Wolfsnacht', desc: 'Schnell und im Rudel. Läuft um kurze Mauern herum.', answer: 'Ziehe die Mauer lang, bis an Wald, Fels oder Wasser.' },
    ram: { name: 'Rammbock', plural: 'Rammböcke', night: 'Rammbocksturm', desc: `Trifft Mauern ${word(E.ram.wallDamage)}mal so hart.`, answer: 'Bogentürme treffen ihn, bevor er an der Mauer steht.' },
    bat: { name: 'Fledermausschwarm', plural: 'Fledermausschwärme', night: 'Fledermausnacht', desc: 'Fliegt über Mauern und Trupps hinweg.', answer: 'Nur Türme treffen Flieger.' },
    shaman: { name: 'Schamane', plural: 'Schamanen', night: 'Schamanenzug', desc: 'Heilt verwundete Gegner neben sich.', answer: 'Magiertürme treffen ihn und seine Gruppe zugleich.' },
    ogre: { name: 'Oger', plural: 'Oger', night: 'Ogernacht', desc: 'Hält viel aus und schlägt schwer zu.', answer: 'Ein Trupp hält ihn an der Mauer fest.' },
    king: { name: 'Nachtkönig', plural: 'Nachtkönige', desc: 'Endgegner. Schlägt Mauern schnell ein.', answer: 'Nur starke Treffer zählen: Baue Türme auf Stufe 3 aus.' },
    hydra: { name: 'Schattenhydra', plural: 'Schattenhydren', desc: 'Endgegner. Heilt alle Gegner neben sich.', answer: 'Nur starke Treffer zählen: Baue Türme auf Stufe 3 aus.' },
    darkness: { name: 'Die Finsternis', plural: 'Finsternisse', desc: 'Endgegner. Fliegt über Mauern und Trupps.', answer: 'Nur Türme treffen sie. Baue sie auf Stufe 3 aus.' },
  },
  boss: 'Endgegner',
  armor: (n) => `Rüstung: Jeder Treffer verliert ${num(n)} Schaden.`,
  council: {
    name: 'Kronrat', point: 'Kronpunkt', points: (n) => many(n, '1 Kronpunkt', 'Kronpunkte'),
    free: (n) => (n > 0 ? many(n, '1 Kronpunkt', 'Kronpunkte') + ' frei' : 'Kein Kronpunkt frei'),
    button: (n) => (n > 0 ? 'Kronrat · ' + num(n) : 'Kronrat'),
    source: (night, boss) => `Jede Nacht bringt ${many(night, '1 Kronpunkt', 'Kronpunkte')}, ein Endgegner ${num(boss)}.`,
    decide: (cost) => 'Beschließen · ' + many(cost, '1 Kronpunkt', 'Kronpunkte'),
    decided: (name) => name + ' beschlossen',
    status: { bought: 'Beschlossen', open: 'Jetzt wählbar', poor: 'Zu wenig Kronpunkte', locked: 'Gesperrt' },
    branches: { economy: 'Wirtschaft', military: 'Militär', magic: 'Magie' },
    nodes: {
      tax: { name: 'Steuern', desc: `Die Burg bringt am Morgen ${gold(N.tax.gold)} mehr.` },
      trade: { name: 'Handelsrouten', desc: `Jedes Haus bringt am Morgen ${gold(N.trade.gold)} mehr.` },
      builders: { name: 'Bauhütte', desc: `Ruinen kosten nur noch ${pct(N.builders.rebuildFactor)}. Am Morgen baut die Bauhütte sie selbst wieder auf, solange das Gold reicht.` },
      charter: { name: 'Handelsrecht', desc: `Jedes Haus bringt am Morgen weitere ${gold(N.charter.gold)}.` },
      armory: { name: 'Waffenkammer', desc: `Stufe 3 kostet bei allen Gebäuden ${pct(1 - N.armory.factor)} weniger. Burgpfeile treffen ${num(N.armory.damage)} härter.` },
      guard: { name: 'Kronwache', desc: 'Ab dem nächsten Morgen stellt jede Kaserne zusätzlich eine starke Kronwache.' },
      volleys: { name: 'Salven', desc: `Burgpfeile treffen weitere ${num(N.volleys.damage)} härter.` },
      drill: { name: 'Drill', desc: `Alle Trupps treffen ${pct(N.drill.factor - 1)} härter.` },
      blessing: { name: 'Burgsegen', desc: `Fehlen der Burg ${num(N.blessing.heal)} Leben, heilt der Segen sie von selbst um ${num(N.blessing.heal)}. Das kostet ${num(N.blessing.manaCost)} Mana; nachts lädt es sich auf.` },
      spring: { name: 'Manaquelle', desc: `Das Mana lädt ${num((N.blessing.regen + N.spring.regen) / N.blessing.regen)}-mal so schnell.` },
      embers: { name: 'Glut', desc: `Magiertürme zaubern ${pct(1 / N.embers.cooldownFactor - 1)} öfter.` },
      reservoir: { name: 'Manaspeicher', desc: `Mehr Mana: Der Burgsegen kann ${word(Math.floor((N.blessing.manaCap + N.reservoir.extraMana) / N.blessing.manaCost))}mal hintereinander heilen.` },
    },
    effects: { income: 'Gold am Morgen', perHouse: 'Zusätzlich je Haus', arrow: 'Schaden je Burgpfeil', manaRate: 'Mana je Sekunde', manaCap: 'Mana höchstens',
      ruin: 'Preis einer Ruine', ruinUnit: '% vom Bau', masterCost: 'Langbogen auf Stufe 3', guard: 'Kronwache je Kaserne', drill: 'Schaden der Trupps', embers: 'Magierturm zaubert alle', seconds: 's', gold: 'Gold', percent: '%' },
    reasons: { pick: 'Wähle einen Beschluss.', day: 'Der Kronrat tagt nur am Tag.', bought: 'Schon beschlossen.', first: (name) => 'Beschließe zuerst ' + name + '.', poor: (n) => (n === 1 ? 'Es fehlt 1 Kronpunkt.' : `Es fehlen ${num(n)} Kronpunkte.`) },
  },
  difficulty: {
    title: 'Schwierigkeit',
    easy: { name: 'Leicht', desc: 'Weniger Gegner.' },
    normal: { name: 'Normal', desc: 'So ist das Spiel gedacht.' },
    hard: { name: 'Schwer', desc: 'Mehr Gegner.' },
  },
  maps: {
    short: { name: 'Kronland', goal: `Überstehe ${word(nights)} Nächte. Am Ende kommt der Nachtkönig.`, story: 'Ein kleines Dorf am Fluss. Hier lernst du Bauen, Mauern und die Burg.' },
    graupass: { name: 'Graupass', goal: `Halte den Pass ${word(nights)} Nächte.`, story: 'Ein Pass mit einem Bach zwischen zwei Bergen. Der Feind kommt von Osten oder Westen.' },
    citadel: { name: 'Steinkrone', goal: `Baue deine Burg in ${word(nights)} Nächten zur ${'Steinburg'} aus.`, story: 'Herbst an der Schlucht. Hier zählt, wie schnell die Burg wächst.' },
    ford: { name: 'Weidenfurt', goal: `Halte die Furt ${word(nights)} Nächte.`, story: 'Ein breiter Fluss teilt das Tal. In Nacht drei rollen Rammböcke an.' },
    moor: { name: 'Nebelmoor', goal: `Halte ${word(nights)} Nächte im Moor.`, story: 'Fledermäuse fliegen über jede Mauer. Hier zählen die Türme.' },
    frost: { name: 'Frostmark', goal: `Überstehe ${word(nights)} Winternächte.`, story: 'Wölfe und Oger ziehen über den Schnee. Spät trägt das Eis auf dem Bach.' },
    heath: { name: 'Rabenhöhe', goal: `Halte ${word(nights)} Nächte auf der Heide.`, story: 'Viele Hügel. Schamanen heilen die Plünderer.' },
    cliff: { name: 'Klippenwacht', goal: `Halte ${word(nights)} Nächte auf der Klippe.`, story: 'Viel Fels, wenig Platz. In Nacht drei kommen die Oger.' },
    deepwood: { name: 'Dornwald', goal: `Halte ${word(nights)} Nächte im Wald.`, story: 'Jede Wiese ist kostbar. Wölfe kommen schnell, Fledermäuse von oben.' },
    summit: { name: 'Nachtzinne', goal: `Halte ${word(nights)} Nächte auf dem Berg.`, story: 'Vier Straßen führen herauf. Am Ende kommt die Finsternis.',
      epilogue: 'Die Finsternis ist fort. Auf allen Karten brennen wieder die Lichter.' },
    endless: { name: 'Endlos', goal: 'Überstehe so viele Nächte wie möglich.', story: `Vier Straßen, kein Ende. Jede ${nth(C.nights.endlessBossEvery)} Nacht kommt ein Endgegner.` },
  },

  // --- Why something does not work (sim) --------------------------------------------------------
  no: {
    action: 'Das geht nicht.',
    gold: (missing) => (missing === 1 ? 'Es fehlt 1 Gold.' : 'Es fehlen ' + gold(missing) + '.'),
    byDay: 'Das geht nur am Tag.',
    nightRuns: 'Die Nacht läuft schon.',
    notNight: 'Es ist keine Nacht.',
    stillFighting: 'Der Kampf dauert noch an.',
    settlers: 'Das bauen deine Siedler selbst.',
    settlersHome: 'Hier wohnen Siedler.',
    squads: `Du führst höchstens ${word(C.troops.maxSquads)} Trupps.`,
    full: 'Dein Dorf ist voll.',
    intact: 'Wähle ein Gebäude, das noch steht.',
    building: 'Wähle ein Gebäude.',
    wallGrows: 'Mauern wachsen mit der Burg.',
    top: 'Dieses Gebäude ist fertig ausgebaut.',
    path: 'Diesen Ausbau gibt es hier nicht.',
    noRuin: 'Hier ist keine Ruine.',
    keepTop: 'Deine Burg ist fertig ausgebaut.',
    closed: (name, stage) => `${name}: erst ab ${stage}.`,
    master: (stage) => 'Erst ab ' + stage,
    wall: 'Tippe auf eine Mauer an einer Straße.',
    noSquad: 'Du hast noch keinen Trupp. Baue eine Kaserne.',
    squadBusy: 'Alle Trupps kämpfen gerade.',
    squadThere: 'Hier steht schon ein Trupp. Kein weiterer ist frei.',
    squadsAtKeep: 'Deine Trupps stehen schon an der Burg.',
    corners: (n) => `Eine Mauer hat höchstens ${num(n)} Ecken.`,
    // Building sites.
    court: 'Zu nah an der Burg.',
    spacing: 'Zu nah am nächsten Gebäude.',
    towerSpacing: 'Zu nah am nächsten Turm.',
    nearWall: 'Zu nah an der Mauer.',
    nowhere: 'Wähle einen Ort auf der Karte.',
    nearRoad: 'Tippe näher an eine Straße.',
    keepNear: 'Zu nah an der Burg.',
    gateWet: 'Ein Tor steht nicht im Wasser.',
    far: 'Zu weit draußen.',
    farGrows: 'Zu weit draußen. Mit der Burg wächst dein Dorf.',
    pool: 'Hier ist ein Tümpel.', sea: 'Hier ist das Meer.', brook: 'Hier fließt der Bach.', rocks: 'Hier liegen Felsen.',
    forest: 'Hier steht Wald. Baue am Waldrand.', ore: 'Hier liegt eine Goldader.',
    nearSea: 'Zu nah am Meer.', nearBrook: 'Zu nah am Bach.', nearPool: 'Zu nah am Tümpel.', road: 'Halte die Straße frei.',
    needs: (name, where) => `${name} braucht einen Platz ${where}.`,
    // Walls: the sentence for the toast, and three words for the sign beside the finger.
    walls: {
      noRoad: ['Zieh die Mauer quer über eine freie Straße.', 'Straße nicht frei'],
      taken: ['Hier ist die Straße schon gesperrt. Zieh bis an das Ende der anderen Mauer.', 'Straße schon gesperrt'],
      gateRoom: ['Ein Gebäude steht zu nah an der Straße. Das Tor braucht Platz.', 'Tor braucht Platz'],
      short: ['Die Mauer ist zu kurz. Zieh weiter.', 'Noch zu kurz'],
      long: ['Die Mauer ist zu lang. Halte kurz an für eine Ecke.', 'Mauer zu lang'],
      wet: ['Ein Tor steht nicht im Wasser.', 'Tor im Wasser'],
      gold: ['Für diese Mauer fehlt Gold.', 'Zu wenig Gold'],
      keep: ['Zu nah an der Burg.', 'Burg zu nah'],
      day: ['Das geht nur am Tag.', 'Nur am Tag'],
      blocked: ['Ein Gebäude steht im Weg.', 'Gebäude im Weg'],
      double: ['Hier steht schon eine Mauer.', 'Hier steht Mauer'],
      full: ['Dein Dorf ist voll.', 'Dorf ist voll'],
      spacing: ['Zu nah am nächsten Gebäude.', 'Gebäude zu nah'],
      far: ['Zu weit draußen.', 'Zu weit draußen'],
      other: ['Hier geht keine Mauer.', 'Hier nicht möglich'],
      over: 'Zieh eine Mauer über eine Straße.',
      further: 'Zieh die Mauer ein Stück weiter.',
    },
  },
  ground: { hill: 'Hügel', range: 'Reichweite', forestEdge: 'am Waldrand', rocks: 'an den Felsen', ore: 'an einer Goldader' },
  // --- Head bar and the buttons below ---------------------------------------------------------------
  hud: {
    gold: 'Gold', goldNext: (n) => `Der nächste Morgen bringt ${gold(n)}.`, keep: 'Leben der Burg', night: 'Nacht', keepStage: (n, all) => `Leben der Burg. Stufe ${num(n)} von ${num(all)}.`, stage: (n, all) => `Stufe ${num(n)} von ${num(all)}`,
    nightOf: (n, all) => (all ? `Nacht ${num(n)} von ${num(all)}` : `Nacht ${num(n)}`),
    startNight: (n) => `Nacht ${num(n)} starten`, skipNight: 'Nacht vorspulen', showResult: 'Ergebnis zeigen',
    left: (n) => (n === 1 ? 'Noch 1 Gegner' : `Noch ${num(n)} Gegner`),
    life: (hp, max) => `${num(hp)} von ${num(max)} Leben`,
    // The start button warns in the card's words: the weakest side and its protection.
    weak: (side, share) => `${side}: Schutz ${pct(share)}`,
    pauseOn: 'Pause', pauseOff: 'Weiter', speed: (n) => num(n) + '×', speedLabel: 'Tempo',
    // What the squads do right now and what a tap can change. "Frei" only means: without a post.
    squads: ({ idle, atKeep, movable, alarm, broken }) => (broken && movable > atKeep ? 'Die Mauer ist gebrochen · Tippe auf die Burg'
      : alarm && movable > atKeep ? 'Gegner an der Burg · Tippe auf die Burg'
      : (alarm || broken) && atKeep ? 'Deine Trupps verteidigen die Burg'
      : idle ? many(idle, '1 Trupp frei', 'Trupps frei') + ' · Tippe auf eine Mauer'
      : atKeep ? many(atKeep, '1 Trupp', 'Trupps') + ' an der Burg · Tippe auf eine Mauer'
      : movable ? 'Alle Trupps stehen an Mauern · Tippe auf eine andere Mauer' : 'Alle Trupps kämpfen'),
    offscreen: (side, n) => `${side} · ${num(n)} Gegner`,
    lockedAt: (stage) => 'Stufe ' + num(stage),
    squadsFull: (n) => `Voll: ${num(n)} Trupps`,
    from: 'ab',
    lastReport: 'Bericht der letzten Nacht',
  },
  count: (type, n) => num(n) + ' ' + (n === 1 ? TEXT.enemies[type].name : TEXT.enemies[type].plural),
  plus: (amount, unit) => '+' + num(amount) + ' ' + unit,
  // The morning's question.
  choice: {
    // The head line: tonight, then every attacked side with its protection (the red signs on the map count the enemies).
    guardWord: 'Schutz', side: (name, share) => `${name} ${pct(share)}`,
    // What tonight will probably cost (sim/night-forecast.js): the keep first, then what falls.
    counting: 'Die Nacht wird eingeschätzt …', falls: 'Die Burg fällt wohl, wenn du nichts mehr tust.',
    keepHolds: 'Burg hält', keepHurt: (share) => `Burg hält mit ${pct(share)}`, noLoss: 'es fällt wohl nichts',
    loss: (name, side, more) => (more ? `${name} im ${side} und ${num(more)} mehr fallen wohl` : `${name} im ${side} fällt wohl`),
    secure: (side) => side + ' sichern', noStep: 'Kein Vorschlag mehr. Baue selbst.',
    // The next tap on „sichern“: what it builds. Its price stands beside it, below it what it does.
    steps: { rebuild: 'Mauer aufbauen', wall: 'Mauer bauen', close: 'Mauer schließen', upgrade: 'Turm ausbauen', tower: 'Neuer Turm', barracks: 'Kaserne' },
    stepTo: (from, to) => `${from} → ${to}`, tower: 'Turm', top: 'Stufe 3',
    effect: (side, before, after) => `${side} ${num(Math.round(before * 100))}\u00a0→\u00a0${pct(after)}`,
    grows: (name) => name,
    advice: 'Rat', // the small mark on the step the game would take next
    house: 'Haus', market: 'Markt', houseGain: (income) => `+${num(income)} je Morgen`,
  },
  // The way to the last night, said every morning from a few nights before it.
  bossPlan: {
    when: (name, nights, side) => (nights === 0 ? `${name} heute Nacht` : nights === 1 ? `${name} morgen Nacht` : `${name} in ${num(nights)} Nächten`) + (side ? ` aus ${side}` : ''),
    // Only towers on level 3 hurt him through his armour: the stage that opens them, then how many stand.
    stage: (stage, cost) => `bis ${stage} ${gold(cost)}`,
    towers: (n) => `Türme auf Stufe 3: ${n === 0 ? 'noch keiner' : num(n)}`,
  },
  // What the map says (canvas signs).
  draw: { end: 'Mauerende', gate: 'Tor', straight: 'gerade', label: (cost, snap) => gold(cost) + (snap ? ' · ' + snap : '') },
  synergy: ({ effect, amount }) => (effect === 'income' ? `+${gold(amount)} am Morgen` : effect === 'range' ? `+${num(amount)} Reichweite` : `Mauer nimmt ${pct(amount)} weniger Schaden`),
  signs: {
    ringOpen: 'Hier ist der Ring noch offen', trail: 'Hier liefen sie um deine Mauer',
    gap: 'Lücke im Ring', from: (side) => 'Von hier: ' + side,
    openEnd: 'Hier gehen sie herum',
    // A wall tonight's attackers walk around: red while the side is open, calm once its towers are enough.
    around: (names, safe) => (safe ? `${list(names)} gehen herum · Türme reichen` : `Offen: ${list(names)} gehen herum`),
    // A threatened wall: who holds it and how much of it stands. Without any squad in the village the sign only speaks of the wall.
    squad: (n, here, wall, squads) => [n ? (here ? (n === 1 ? '1 Soldat' : num(n) + ' Soldaten') : num(n) + ' unterwegs') : squads ? 'Kein Trupp hier' : '',
      wall < 1 ? 'Mauer ' + pct(wall) : ''].filter(Boolean).join(' · '),
  },
  toast: {
    wallBuilt: (cost) => 'Mauer gebaut · −' + gold(cost), demolished: (refund) => 'Abgerissen · +' + gold(refund),
    level: (n) => `Stufe ${num(n)} erreicht`, squadSent: 'Trupp ist unterwegs',
    // The night says what falls (one line; more than one: the first and how many more).
    lost: (name, side, wall, more) => (wall ? `Die Mauer im ${TEXT.compass[side]} ist gebrochen` : `${name} im ${TEXT.compass[side]} zerstört`) + (more ? ` · und ${num(more)} mehr` : ''),
    keepGuard: (n) => many(n, 'Ein Trupp läuft', 'Trupps laufen') + ' zur Burg',
    ringClosed: (gates) => `Der Ring ist geschlossen. Wachen schießen von ${many(gates, 'einem Tor', 'Toren')}.`,
    overGap: 'Zieh eine Mauer über die Lücke.',
    keepGrown: (stage, unlock) => `${stage} steht. Neu: ${unlock}. Siedler bauen von selbst dazu.`,
  },
  enemyCard: {
    around: 'geht um deine Mauer herum', keep: 'greift die Burg an', troops: 'kämpft mit deinem Trupp', marches: 'zieht zur Burg',
    hits: (name) => 'greift an: ' + name, building: 'Gebäude', held: 'Deine Mauer ist lang genug: Er muss sie brechen.',
    line: (name, hp, max, doing) => `${name} · ${num(hp)} von ${num(max)} Leben · ${doing}`,
  },

  // --- Sheets: building, placing, keep ------------------------------------------------------------------
  sheet: {
    cost: (n) => gold(n), from: (n) => 'ab ' + gold(n),
    title: (name, level) => (level ? `${name} · Stufe ${num(level)}` : name), ruin: (name) => name + ' · Ruine', move: (name) => name + ' versetzen',
    chips: { income: 'Gold am Morgen', damage: 'Schaden', range: 'Reichweite', soldiers: 'Soldaten', life: 'Leben', keepLife: 'Leben der Burg', arrow: 'Schaden je Pfeil' },
    gain: (label, before, after) => `${label} ${num(before)} → ${num(after)}`,
    // One line per source of a bonus (sim/synergies.js bonusParts): the ground, then the neighbour.
    bonus: (part) => (part.source === 'ground' ? `${part.label}: ${TEXT.plus(part.amount, part.unit)}` : `${TEXT.buildings[part.partner].name} daneben: ${TEXT.synergy(part)}`),
    // (a bonus that already names its building is not named twice: "Mauer daneben nimmt 20 % weniger Schaden")
    // The parts of the number above that come from the place: "Darin: Hügel +45 · Mauer daneben +35".
    within: (parts) => 'Darin: ' + parts.map(p => (p.source === 'ground' ? p.label : p.source === 'council' ? TEXT.council.name : TEXT.buildings[p.partner].name + ' daneben') + ' +' + num(p.amount)).join(' · '),
    beside: (name, text) => (text.startsWith(name + ' ') ? `${name} daneben ${text.slice(name.length + 1)}` : `${name} daneben: ${text}`),
    forOther: (name, text) => (text.startsWith(name + ' ') ? text : `${name}: ${text}`),
    rebuild: (cost) => 'Wieder aufbauen · ' + gold(cost),
    woundsBoss: 'Trifft den Endgegner trotz Rüstung hart.',
    wallMade: (kind) => `Heute: ${kind}. Mauern wachsen mit der Burg.`,
    sendSquad: 'Trupp schicken', relocate: 'Versetzen', demolish: 'Abreißen',
    moveCost: (cost) => 'Versetzen · ' + gold(cost),
    placeWall: 'Zieh quer über die rote Straße. An den hellen Kästchen (Wald, Fels, Wasser) schließt die Mauer dicht an. Kurz anhalten setzt eine Ecke.',
    placeWallFirst: 'Zieh mit dem Finger quer über die rote Straße. Kurz anhalten setzt eine Ecke.',
    // Before the place is chosen: what the tower does, and what a place can add (the dashed hills, the green dots at walls).
    placeTower: (damage, range, hill, wall) => `Schaden ${num(damage)}, Reichweite ${num(range)}.` + (hill ? ` Auf einem Hügel (gestrichelter Rand): Reichweite +${num(hill)}.` : '') + (wall ? ` An einer Mauer (grüne Punkte): +${num(wall)}.` : ''),
    towerHere: (damage, range, parts) => `Schaden ${num(damage)} · Reichweite ${num(range)}` + (parts.length ? ' (' + TEXT.sheet.within(parts).replace('Darin: ', '') + ')' : ''),
    exposed: { road: 'Vor der Mauer: Gegner greifen hier an, bevor die Mauer sie hält.', around: 'Am Weg um die Mauer: Wer herumgeht, greift hier an.' },
    // What a purchase does to the protection the card shows.
    guardGain: (side, before, after, boss) => `Schutz ${side}${boss ? ' gegen den Endgegner' : ''} ${pct(before)} → ${pct(after)}`,
    guardSame: (side, share) => `Schutz ${side} bleibt ${pct(share)}.`,
    houseHere: (income, here = true) => `Bringt${here ? ' hier' : ''} jeden Morgen ${gold(income)}.`,
    houseDots: (amount) => `Grüne Punkte: Neben einem Hof bringt es ${num(amount)} mehr.`,
    barracksFree: `Der Platz ist frei wählbar: Der Trupp läuft nachts zu jeder Mauer. Höchstens ${word(C.troops.maxSquads)} Trupps.`,
    barracksAny: 'Der Platz ist frei wählbar: Der Trupp läuft nachts zu jeder Mauer.',
    place: (desc) => desc + ' Tippe auf eine freie Stelle.',
    okWall: 'Der Haken baut die Mauer. Zieh neu, um sie zu ändern.', ok: 'Der Haken baut. Tippe woanders hin, um den Platz zu ändern.',
    tearDown: 'Lange auf eine Mauer drücken reißt sie ab.',
    confirm: (cost) => '✓ ' + gold(cost), cancel: 'Verwerfen', build: 'Bauen',
    showRing: 'Ring zeigen', pickRing: 'Wähle deinen Ring:',
    ringWhy: 'Ein geschlossener Ring: Niemand geht mehr um deine Mauern, an jedem Tor schießen Wachen.',
    ringPiece: (pieces, cost, total) => (pieces > 1 ? `Ringplan: ${num(pieces)} Stücke, zusammen ${gold(total)}. Der Haken baut nur dieses Stück für ${gold(cost)}.` : `Der Haken baut das letzte Stück des Rings für ${gold(cost)}.`),
    ringFree: 'Das Kreuz schließt den Plan. Du kannst jede Mauer auch selbst mit dem Finger ziehen.',
    rings: { near: ['Enger Ring', 'Billig. Häuser draußen bleiben ungeschützt.'], far: ['Weiter Ring', 'Teurer. Schützt mehr Häuser und Höfe.'] },
    inside: (n, all) => `${num(n)} von ${num(all)} Gebäuden drinnen`,
    closesRing: (gates) => `Schließt den Ring: Wachen schießen von ${many(gates, 'einem Tor', 'Toren')}.`,
    // Ways around a wall.
    noWay: (side) => (side ? side + ': ' : '') + 'Kein Weg herum. Gegner müssen die Mauer brechen.',
    longEnough: (side) => (side ? side + ': ' : '') + 'Lang genug. Kein Gegner geht herum.',
    longTonight: (side, later) => (side ? side + ': ' : '') + `Heute Nacht geht niemand herum. ${list(later)} gehen herum, wenn sie kommen.`,
    walkAround: (side, names) => (side ? side + ': ' : '') + `${list(names)} gehen am offenen Ende herum (roter Pfeil). Zieh bis an Wald, Fels oder Wasser. Ein Hügel hält niemanden auf.`,
    otherEnd: (side) => `${side}: Der Weg führt am anderen Ende herum. Schließe auch dieses Ende.`,
    otherEndRing: (side) => `${side}: Der Weg führt am anderen Ende herum. Zieh die Ringmauer an die markierte Lücke.`,
    closed: (side) => `${side}: Kein Weg mehr um die Mauer. Gegner müssen sie brechen.`,
    longer: (side, names) => `${side}: ${list(names)} gehen weiter herum. Diese Mauer schließt die Lücke nicht.`,
    longerStops: (side, names) => `${side}: Für ${list(names)} ist der Weg herum jetzt zu lang. Sie müssen die Mauer brechen.`,
    keep: (stage) => 'Burg · ' + stage, keepStages: 'Die fünf Stufen der Burg',
    keepBuild: (stage, cost) => `${stage} bauen · ${gold(cost)}`, keepDone: 'Deine Burg ist fertig ausgebaut.', keepNew: (name) => 'Neu: ' + name,
  },

  // --- Morning report and end of a game -------------------------------------------------------------
  report: {
    survived: (n) => `Nacht ${num(n)} überstanden`, fell: (n) => `Nacht ${num(n)}`,
    gold: 'Gold', keep: 'Leben der Burg', lost: 'Gebäude zerstört',
    more: 'Mehr zur Nacht', on: 'Weiterbauen', toResult: 'Zum Ergebnis',
    kills: 'Besiegte Gegner', troopsLost: 'Verlorene Soldaten', around: 'Um deine Mauern gelaufen', guardShots: 'Pfeile der Wachen',
    income: 'Woher das Gold kommt', sources: { keep: 'Burg', houses: 'Häuser', council: 'Kronrat' },
    history: 'Leben der Burg in den letzten Nächten', historyOne: (night, hp, max) => `Nacht ${num(night)}: ${num(hp)} von ${num(max)} Leben`,
    damages: 'Schäden an Gebäuden', damagesPartial: 'Schäden seit dem Laden', moreDamages: (n) => `+ ${num(n)} weitere`,
    ruined: 'Zerstört', minus: (n) => '−' + num(n) + ' Leben',
    mostFrom: (side, n) => `Meiste Treffer aus ${side}: ${num(n)} Leben`, untouched: 'Burg und Gebäude blieben heil.', noLoss: 'Keine Verluste.',
    rebuilt: (n, cost) => `Die Bauhütte baute ${many(n, 'eine Ruine', 'Ruinen')} wieder auf (${gold(cost)}).`,
    showTrail: 'Zeig mir, wo sie um die Mauer liefen',
    where: (name, kind, side, several) => (side == null ? name : kind === 'wall' ? `${name} im ${TEXT.compass[side]}` : `${name} · ${several ? 'vor allem ' : ''}aus ${TEXT.compass[side]}`),
  },
  end: {
    won: 'Deine Burg hat gehalten!', lost: 'Deine Burg ist gefallen', missed: 'Die Burg wurde nicht fertig',
    wonLine: (n) => `Du hast alle ${num(n)} Nächte überstanden.`,
    wonGoal: (n, stage) => `Deine Burg wurde zur ${stage} und hielt ${num(n)} Nächte.`,
    missedLine: (n, stage) => `Du hast ${num(n)} Nächte überstanden. Aber die Burg wurde keine ${stage}.`,
    lostLine: (night, all) => (all ? `Nacht ${num(night)} von ${num(all)}.` : `Nacht ${num(night)}.`),
    endlessNights: (n) => 'Überstandene Nächte: ' + num(n), best: (n) => 'Dein Bestwert: ' + num(n),
    stars: (n) => `${num(n)} von 3 Sternen`,
    starKeep: ['Die Burg hatte am Ende mehr als die Hälfte ihres Lebens.', 'Für den zweiten Stern: Halte die Burg über der Hälfte ihres Lebens.'],
    starBuildings: ['Kein Gebäude ging verloren.', 'Für den dritten Stern: Verliere kein Gebäude.'],
    // One reason, one piece of advice.
    why: {
      flyers: (enemy, side) => `${enemy} flogen aus ${side} über deine Mauern.`,
      boss: (enemy, side) => `${enemy} brach aus ${side} durch.`,
      bossTowers: (enemy, side) => `${enemy} brach aus ${side} durch.`,
      breach: (enemy, side) => `${enemy} brachen im ${side} durch deine Mauer.`,
      open: (enemy, side) => `${enemy} kamen aus ${side}. Dort stand keine Mauer.`,
      weak: (enemy, side) => `${enemy} kamen aus ${side} bis zur Burg.`,
    },
    advice: {
      flyers: 'Rat: Mauern halten Flieger nicht auf. Baue Bogentürme an diese Seite.',
      boss: 'Rat: Baue die Burg früh zur Festung aus. Erst sie erlaubt Türme der Stufe 3: Die treffen den Endgegner trotz Rüstung hart.',
      bossTowers: 'Rat: Bringe deine Türme auf Stufe 3 und baue Kasernen. Ein Turm auf Stufe 1 kratzt den Endgegner nur.',
      breach: 'Rat: Stelle mehr Türme hinter die Mauer und schicke nachts einen Trupp hin.',
      breachAlone: 'Rat: Stelle mehr Türme hinter die Mauer und baue eine Kaserne. Ihr Trupp hält die Mauer.',
      open: 'Rat: Zieh am Morgen eine Mauer über die rote Straße und stelle Türme dahinter.',
      weak: 'Rat: Stelle mehr Türme an die rote Seite, bevor du die Burg ausbaust.',
    },
    unused: (g, towers) => `${gold(g)} blieben übrig. Das sind ${many(towers, 'ein Bogenturm', 'Bogentürme')}.`,
    unusedStrong: (g, towers) => `${gold(g)} blieben übrig. Das reicht, um ${many(towers, 'einen Turm', 'Türme')} auf Stufe 3 zu bringen.`,
    unusedPoints: (n) => `${many(n, 'Ein Kronpunkt blieb', 'Kronpunkte blieben')} im Kronrat liegen.`,
    stats: { kills: 'Besiegte Gegner', built: 'Gebaute Gebäude', lost: 'Verlorene Gebäude', gold: 'Verdientes Gold' },
    again: (map) => 'Nochmal · ' + map, nextMap: (map) => 'Weiter · ' + map, opened: (map, story) => `Als Nächstes: ${map}. ${story}`,
    lastNight: 'Die letzte Nacht ansehen',
  },
  error: { title: 'Etwas ist schiefgelaufen', sub: 'Dein Dorf ist gesichert.', on: 'Weiterspielen', reload: 'Letzten Stand laden',
    fresh: 'Dein Spielstand war beschädigt. Du beginnst ein neues Dorf.' },

  // --- Map picker ----------------------------------------------------------------------------------
  picker: {
    title: 'Karte wählen',
    sub: (n) => `${num(n)} Karten. Gewinnst du eine, öffnet sich die nächste. ${STARS}`,
    roads: (n) => `${num(n)} Straßen`, play: 'Spielen', lockedBy: (map) => `Gewinne zuerst ${map}.`, number: (i, name) => `${num(i)}. ${name}`,
    running: (night) => 'Läuft · ' + night,
  },

  // --- The introduction: one sentence at a time -----------------------------------------------------
  guide: {
    label: (n, all) => `Einführung · ${num(n)} von ${num(all)}`,
    steps: {
      goal: `Das ist deine Burg: Halte sie ${word(nights)} Nächte lang.`,
      danger: 'Rot zeigt dir: Von dort kommt heute Nacht der Feind.',
      pickTower: 'Tippe auf „Bogenturm“.',
      placeTower: 'Tippe auf den Kreis neben der roten Straße.',
      confirmTower: 'Der Haken baut den Turm.',
      startNight: 'Starte die Nacht.',
      watch: 'Dein Turm schießt von selbst.',
      pickHouse: 'Tippe auf „Haus“: Es bringt jeden Morgen Gold.',
      placeHouse: 'Tippe auf den Kreis.',
      confirmHouse: 'Der Haken baut das Haus.',
      pickWall: 'Heute kommen mehr: Tippe auf „Mauer“.',
      drawWall: 'Zieh mit dem Finger quer über die rote Straße.',
      confirmWall: 'Der Haken baut die Mauer.',
      lose: 'Fällt das Leben deiner Burg auf null, hast du verloren.',
      // The way to the last night, said before the first free morning: the pips under the life bar count the stages.
      get plan() { return `Nacht ${word(nights)} bringt den ${TEXT.enemies[C.campaigns[C.guide.map].boss].name}: Baue die Burg vorher zur ${TEXT.stages.at(-1)} aus.`; },
      startNight2: 'Starte die zweite Nacht.',
    },
    wrong: { build: 'Tippe erst auf das markierte Feld.', spot: 'Tippe auf den Kreis.', night: 'Baue erst, was die Einführung zeigt.', talk: 'Tippe erst oben auf „Weiter“.' },
    done: 'Einführung geschafft. Ab jetzt entscheidest du. ' + STARS,
  },
  // One line when something appears for the first time.
  tips: {
    choice: `Schutz zeigt, wie gut eine Seite heute Nacht hält. Ab ${pct(C.threat.safe)} hält die Burg. Darunter steht, was wohl fällt. „Rat“ zeigt den nächsten Schritt.`,
    council: 'Jede Nacht bringt einen Kronpunkt. Im Kronrat machst du dein Dorf stärker.',
    special: 'Jede dritte Nacht ist besonders. Tippe nachts auf einen Gegner: Du siehst, was gegen ihn hilft.',
    squad: 'Du hast einen Trupp. Der Schutz zählt ihn mit: Tippe nachts auf eine Mauer, er läuft hin.',
    twoSides: 'Heute kommen sie von zwei Seiten.',
    ruin: 'Ein Gebäude ist zerstört. Tippe auf die Ruine: Der Wiederaufbau ist billig.',
    upgrade: 'Tippe auf ein Gebäude: Du kannst es ausbauen.',
    newRoad: 'Eine neue Straße ist offen. Sieh dir an, woher sie kommen.',
  },

  // --- "So spielst du": five cards and the lists to look things up ---------------------------------
  manualCards: [
    { id: 'goal', title: 'Dein Ziel', lines: [`Halte deine Burg ${word(nights)} Nächte.`, 'Fällt ihr Leben auf null, hast du verloren.', STARS] },
    { id: 'touch', title: 'Bauen', lines: ['Tippe unten auf ein Gebäude, dann auf die Karte. Der Haken baut.', 'Mauer: Zieh mit dem Finger quer über die Straße.', 'Ein Finger schiebt die Karte, zwei Finger zoomen.'] },
    { id: 'gold', title: 'Gold und Ausbau', lines: [`Jeden Morgen kommt Gold. Jedes Haus bringt ${num(C.buildings.house.income)} dazu.`, 'Baue die Burg aus: Jede Stufe öffnet etwas Neues.', 'Tippe auf ein Gebäude, um es auszubauen.'] },
    { id: 'danger', title: 'Die Nacht', lines: ['Rot zeigt am Morgen, woher der Feind kommt.', `Jede ${nth(C.nights.specialEvery)} Nacht ist besonders.`, `In Nacht ${word(nights)} kommt der Endgegner.`] },
    { id: 'tips', title: 'Drei Tipps', lines: ['Mauer über die rote Straße, Türme dahinter.', 'Erst sichern, dann ausbauen.', 'Mit einer Kaserne: Tippe nachts auf eine Mauer, der Trupp läuft hin.'] },
  ],
  manualTabs: { cards: 'Anleitung', lookup: 'Nachschlagen' },
  cardOf: (n, all) => `${num(n)} von ${num(all)}`,
  lookup: {
    lists: { signs: 'Zeichen', buildings: 'Gebäude', keep: 'Burg', enemies: 'Gegner' },
    signs: [
      ['coin', 'Gold', `Kommt jeden Morgen. Die Burg bringt mindestens ${num(C.economy.castleIncome)}, jedes Haus mindestens ${num(C.buildings.house.income)}. Stufen, Nachbarn und der Kronrat bringen mehr.`],
      ['moon', 'Nacht', `Am Tag baust du. Nachts greift der Feind an. Nach ${word(nights)} Nächten hast du gewonnen.`],
      ['keep', 'Leben der Burg', 'Fällt es auf null, hast du verloren. Am Morgen ist die Burg wieder heil.'],
      ['shield', 'Schutz', 'Der Balken zeigt, wie gut eine Seite heute Nacht hält. Grün reicht.'],
      ['crown', 'Kronpunkt', `Jede Nacht bringt ${num(C.council.pointsPerNight)}, ein Endgegner ${num(C.council.pointsPerBoss)}. Im Kronrat wählst du damit Beschlüsse.`],
      ['lock', 'Gesperrt', 'Öffnet sich mit einer höheren Stufe der Burg.'],
      ['flag', 'Rote Seite', 'Von dort kommt heute Nacht der Feind. Das Schild zeigt, wer kommt und wie viele.'],
    ],
    price: (n) => gold(n), free: 'kostet nichts', upgradePrice: (n) => 'Ausbau · ' + gold(n),
    stage: (cost, unlock) => (cost ? `${gold(cost)} · Neu: ${unlock}` : 'Damit beginnst du'),
    stageGives: (income, hp) => `${gold(income)} am Morgen · ${num(hp)} Leben`,
    upgrade: (name, cost) => `${name} · ${gold(cost)}`,
    squadLine: `Ein Trupp hat ${num(C.troops.capPerBarracks)} Soldaten. Du führst höchstens ${word(C.troops.maxSquads)} Trupps.`,
    wallLine: (hp) => `Preis nach Länge. Hält ${num(hp)} Leben aus.`,
    enemyLife: (hp) => `${num(hp)} Leben`,
  },
};

/** The player's name for a building at its level ("Markt", "Langbogen", "Festungsmauer"). */
export function buildingName(type, level = 1, path = null) {
  if (type === 'palisade') return TEXT.buildings.palisade.name;
  if (level > 1 && path && TEXT.upgrades[type]?.[path]) return TEXT.upgrades[type][path].name;
  if (level > 1 && TEXT.settlerGrown[type]) return TEXT.settlerGrown[type];
  return TEXT.buildings[type].name;
}

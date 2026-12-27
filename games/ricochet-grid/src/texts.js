// Every word the player reads, in one place (German). A second language is a second table of the same shape.
// Numbers never stand in a sentence by hand: they come from CONFIG, so the text always fits the game.
import { CONFIG } from './config.js';

const C = CONFIG, E = C.economy, lens = C.waveTable.map(r => r.len);
const de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
/** A number as the player reads it: 1.250 · 3,5 · −15 (never "-0"). */
export const num = (n) => de.format(n || 0).replace('-', '−');
/** A share with its sign: +15 % · −8 %. */
export const pct = (v) => `${v < 0 ? '−' : '+'}${num(Math.abs(Math.round(v * 100)))}\u00a0%`;
const bosses = C.waveTable.map((r, i) => (Object.keys(r.mix).some(t => C.enemies[t].boss) ? i + 1 : 0)).filter(Boolean);
const core = (id) => C.cores[id].fx;

export const TEXT = {
  title: 'Ricochet Grid',
  // Buttons: a verb, or a verb with its object.
  play: 'Spielen', resume: 'Weiter', newRun: 'Neue Partie', again: 'Nochmal', toTitle: 'Zum Titel', endless: 'Endlos weiter',
  manual: 'So spielst du', howTab: 'Anleitung', lookup: 'Nachschlagen', intro: 'Einführung', restart: 'Neu starten', back: 'Zurück', next: 'Weiter', close: 'Schließen',
  soundOn: 'Ton: an', soundOff: 'Ton: aus', skip: 'Einführung überspringen', ok: 'Los',
  ends: 'Beendet diese Partie:', // menu: the label over the buttons that cost the run
  menu: 'Menü', pause: 'Pause', version: (v) => `Version ${v}`,
  rotate: 'Dreh dein Gerät ins Querformat.',
  // HUD and shop.
  life: 'Leben', light: 'Licht', wave: 'Welle', seconds: 's',
  waveOf: (n, all) => `Welle ${n} von ${all}`, waveN: (n) => `Welle ${n}`,
  done: (n) => `Welle ${n} geschafft`, showFoes: 'Gegner ansehen', showBoss: 'Boss ansehen', // the button over "Welle n starten": what the next wave brings
  swept: (n) => `davon lag am Ende noch da: ${num(n)}`, // light that still lay on the field when the wave ended (it is part of the sum before)
  interestOf: (n, per, cap) => `+${num(n)} Zinsen (1 je ${num(per)} Licht${n >= cap ? `, höchstens ${num(cap)}` : ''})`, // the rule stands where the number stands
  beaten: 'besiegt', // the banner when a boss falls: its name above
  bossDown: (name, light) => `${name} besiegt (${num(light)} Licht)`, bossLeft: (name) => `${name} nicht besiegt`,
  // Before a boss wave (the list of its enemies) and after a won run.
  bossRule: (name, light) => `Boss-Welle: Halte durch, bis die Uhr abläuft. Besiegst du den ${name}, endet die Welle sofort und er lässt ${num(light)} Licht fallen.`,
  endBoss: (name, down) => (down ? `${name} besiegt.` : `${name} überstanden.`),
  armorHit: (v) => `Treffer ${v > 0 ? '−' : '+'}${num(Math.abs(v))}`, // what armour does, said at the item
  buy: 'Kaufen', sell: 'Verkaufen', reroll: 'Neue Karten', start: (n) => `Welle ${n} starten`,
  damage: 'Schaden', slow: 'Bremse',
  full: 'Alle Plätze voll: Verkaufe eine Einheit.', maxed: 'Schon ★★★★.',
  lacks: 'Es fehlen',
  lastUnit: 'Deine letzte Einheit bleibt.',
  starter: 'Start-Einheit: kein Erlös.',
  dealt: 'Schaden letzte Welle', lastWave: (n) => `Letzte Welle: ${num(n)} Schaden`,
  // Title: cores and danger.
  danger: 'Gefahr', baseRules: 'Die Grundregeln.', locked: 'Noch gesperrt:',
  dangerLocked: (n) => `Gewinne zuerst auf Gefahr ${n}.`,
  // Questions before something is lost.
  ask: {
    restart: { q: 'Neu starten?', sub: 'Die laufende Partie geht verloren.', yes: 'Neu starten' },
    newRun: { q: 'Neue Partie beginnen?', sub: 'Die gespeicherte Partie geht verloren.', yes: 'Neue Partie' },
    intro: { q: 'Einführung starten?', sub: 'Die laufende Partie geht verloren.', yes: 'Einführung starten' },
  },
  // End of a run.
  won: 'Geschafft', lost: 'Kern gefallen', foes: 'Besiegt',
  hurtBy: (name, dmg) => `${name}: −${num(dmg)} Leben`,
  adviceUnits: (n) => (n === 1 ? 'Du hattest nur 1 Einheit: Kauf zuerst Einheiten.' : `Du hattest nur ${n} Einheiten: Kauf zuerst Einheiten.`),
  adviceLight: (n) => `Du hattest ${num(n)} Licht übrig: Gib es vor der Welle aus.`,
  newCore: (name) => `Neuer Kern: ${name}`, dangerOpen: (n) => `Gefahr ${n} ist offen`, chooseNew: 'Wähle das im Titel vor der nächsten Partie.', record: 'Rekord im Endlos-Modus',
  // Something broke.
  error: { title: 'Etwas ist schiefgelaufen', saved: 'Dein Spielstand ist gesichert.', reset: 'Die laufende Partie war beschädigt und wurde entfernt. Deine Kerne bleiben.', reload: 'Weiterspielen' },

  // Guided first run: one sentence at a time, at the thing itself. `again` = said bolder after a while without the move.
  guide: {
    goal: `Du bist der Kern: Überlebe ${C.waves} Wellen.`,
    mate: (unit) => `Das ist dein ${unit}. Er kämpft allein, du lenkst nur den Kern.`,
    move: 'Schieb den Finger und lass ihn liegen: Der Kern läuft weiter.',
    moveAgain: 'Leg einen Finger aufs Feld, schieb ihn und halte ihn dort.',
    stop: 'Lass los oder schieb zurück: Der Kern bleibt stehen.',
    dodge: 'Orange ist Gefahr: Weich aus.',
    unit: (unit) => `Treffer! Dein ${unit} kämpft allein.`,
    light: 'Licht im gestrichelten Kreis fliegt zu dir. Damit kaufst du.',
    lightAgain: 'Lauf zu den gelben Rauten.',
    clock: 'Halte durch, bis die Uhr bei 0 ist.',
    pick: 'Kauf dir Hilfe: Tippe auf eine Karte.',
    pickOther: 'Dafür fehlt dir Licht: Tippe auf eine andere Karte.',
    buyUnit: (unit) => `Der ${unit} kämpft für dich: Tippe auf „Kaufen“.`,
    buyItem: 'Der Gegenstand macht dich stärker: Tippe auf „Kaufen“.',
    star: `Dieselbe Einheit nochmal kaufen: ★★, ${num(C.tier.power[1])}-facher Schaden.`,
    go: 'Starte die nächste Welle.',
    poor: 'Zu wenig Licht: Starte die Welle und sammle mehr.',
    cross: 'Ein Kreuz zeigt: Hier erscheint gleich ein Gegner.',
    life: 'Treffer kosten Leben: Bei 0 ist die Partie vorbei.',
  },
  // Said once, the first time it matters.
  tips: {
    foe: (name, tip) => `Neu: ${name}. ${tip}`,
    boss: (name) => `${name}: Halte durch bis 0. Besiegst du ihn, endet die Welle sofort.`,
    fade: 'Blasses Licht erlischt gleich. Was am Wellenende liegt, gehört dir.',
    shrink: 'Der Rahmen rückt nach innen: Dein Feld wird kleiner.',
    star: 'Gleiche Einheit noch einmal kaufen: ein Stern mehr.',
    refill: 'Jede Welle beginnt mit vollem Leben.',
    safe: 'Ein Treffer stößt Gegner weg und schützt dich kurz (weißer Ring).',
    hit: 'Ein Gegner blitzt weiß auf, wenn er getroffen wird.',
    prices: 'Mit jeder Welle werden die Karten etwas teurer.',
    reroll: `„Neue Karten“ kostet bei jedem Tipp ${C.shop.rerollStep} Licht mehr, im nächsten Shop wieder ${C.shop.rerollBase}.`,
    dealt: 'Die Zahl an jeder Einheit: ihr Schaden in der letzten Welle.',
    again: (n) => `Welle ${n} beginnt neu.`,
  },

  // „So spielst du“: five cards.
  cards: [
    { id: 'goal', title: 'Dein Ziel', lines: [`Überlebe ${C.waves} Wellen. Jede dauert ${Math.min(...lens)} bis ${Math.max(...lens)} Sekunden.`, `In Welle ${bosses.join(' und ')} kommt ein Boss: Halte durch oder besiege ihn.`] },
    { id: 'move', title: 'Steuerung', lines: ['Schieb den Finger in eine Richtung: Der Kern läuft dorthin, solange der Finger liegt.', 'Lass los oder schieb zurück zur Mitte: Er bleibt stehen.', 'Deine Einheiten kämpfen allein. Du lenkst nur den Kern.'] },
    { id: 'shop', title: 'Licht und Shop', lines: ['Gegner lassen Licht fallen: Damit kaufst du nach jeder Welle.', `Licht erlischt nach ${num(E.fade)} Sekunden. Der Rest am Wellenende gehört dir.`, 'Gleiche Einheit noch einmal: ein Stern mehr.'] },
    { id: 'danger', title: 'Gefahren', lines: ['Alles in Orange schadet dir. Ein Kreuz zeigt, wo Gegner erscheinen.', `Nach einem Treffer bist du ${num(C.core.safe)} Sekunden geschützt.`, 'Jede Welle beginnt mit vollem Leben.'] },
    { id: 'tips', title: 'Drei Tipps', lines: ['Lauf Bögen, nie in die Ecke.', 'Kauf zuerst Einheiten, dann Gegenstände.', `Spar Licht: Je ${E.interestPer} gibt es 1 Zinsen, höchstens ${E.interestCap}.`] },
  ],
  tabs: { units: 'Einheiten', items: 'Gegenstände', enemies: 'Gegner', signs: 'Werte und Zeichen' },
  cardOf: (i, n) => `${i} von ${n}`,

  // `text` = on the card (at most four words) · `special` = what ★★★★ adds · `what` = one sentence in the lookup.
  units: {
    runner: { name: 'Läufer', text: 'Prallt ab und rammt.', special: 'Nach Abprall doppelt hart.', what: 'Prallt am Rand ab und fliegt dicht an dir vorbei.' },
    orbiter: { name: 'Orbiter', text: 'Kreist um dich.', special: 'Ein Zwilling kreist gegenüber.', what: 'Kreist eng um dich und stößt Gegner weg.' },
    gunner: { name: 'Schütze', text: 'Schießt auf Gegner.', special: 'Schüsse durchdringen zwei Gegner.', what: 'Läuft neben dir und schießt auf den nächsten Gegner.' },
    shuttle: { name: 'Pendler', text: 'Stößt zu, kehrt zurück.', special: 'Seine Bahn brennt.', what: 'Stößt zum nächsten Gegner und kehrt zu dir zurück.' },
    tracer: { name: 'Spurleger', text: 'Zieht eine brennende Spur.', special: 'Die Spur bleibt länger.', what: `Prallt ab. Seine Spur brennt ${num(C.units.tracer.wallLife)} Sekunden.` },
    pulsar: { name: 'Pulsar', text: 'Sendet Schockwellen.', special: 'Schockwellen bremsen Gegner.', what: 'Kreist weit um dich und trifft alles in seiner Nähe.' },
    weaver: { name: 'Weber', text: 'Sein Faden schneidet.', special: 'Ein zweiter Faden.', what: 'Zieht eine Acht um dich. Der Faden zu dir schneidet.' },
    anchor: { name: 'Anker', text: 'Bremst Gegner im Kreis.', special: 'Der Kreis brennt.', what: `Folgt dir langsam. In seinem Kreis sind Gegner ${num(C.units.anchor.slow[0] * 100)} % langsamer.` },
  },
  items: { force: 'Wucht', heart: 'Herz', spring: 'Federn', boots: 'Sohlen', magnet: 'Magnet', plate: 'Panzer', glass: 'Glas', lead: 'Blei', giant: 'Riese', rush: 'Rausch', sprint: 'Sprint', lens: 'Linse' },
  values: {
    hp: { name: 'Leben', what: 'So viel hältst du aus. Jede Welle beginnt voll.' },
    dmg: { name: 'Schaden', what: 'So viel härter treffen deine Einheiten.' },
    speed: { name: 'Einheiten-Tempo', what: 'Deine Einheiten fliegen schneller und feuern öfter.' },
    move: { name: 'Lauftempo', what: 'So viel schneller läufst du.' },
    collect: { name: 'Sammelradius', what: 'Der gestrichelte Kreis um dich: Licht darin fliegt zu dir.' },
    armor: { name: 'Rüstung', what: 'So viel weniger kostet jeder Treffer. Im Minus: mehr.' },
  },
  signs: {
    light: { name: 'Licht', what: 'Dein Geld. Eine Zahl daneben zeigt seinen Wert.' },
    cross: { name: 'Kreuz', what: 'Hier erscheint gleich ein Gegner.' },
    lane: { name: 'Band', what: 'Hier stößt gleich ein Gegner durch: Geh zur Seite.' },
    arc: { name: 'Bogen am Gegner', what: 'Sein Leben. Je kürzer, desto weniger.' },
    bolt: { name: 'Kugel', what: 'Heller Punkt mit Schweif. Langsam: Lauf quer.' },
    star: { name: 'Sterne', what: `Stärke einer Einheit, ★ bis ${'★'.repeat(C.tier.max)}.` },
  },
  // `what` = what it does · `tip` = what helps (also the advice after a lost run).
  enemies: {
    runner: { name: 'Jäger', what: 'Läuft dir nach.', tip: 'Lauf Bögen, nie in die Ecke.' },
    swarm: { name: 'Schwarm', what: 'Viele kleine, schnell.', tip: 'Ein Orbiter hält den Schwarm ab.' },
    brute: { name: 'Brocken', what: 'Langsam, hält viel aus.', tip: 'Er ist langsam: Halte Abstand.' },
    divider: { name: 'Teiler', what: 'Zerfällt in zwei Hälften.', tip: 'Er zerfällt: Bleib nach dem Treffer weg.' },
    half: { name: 'Hälfte', what: 'Ein halber Teiler, schnell.', tip: 'Er zerfällt: Bleib nach dem Treffer weg.' },
    charger: { name: 'Stürmer', what: 'Bleibt stehen, zeigt seine Bahn, stößt zu.', tip: 'Er zeigt seine Bahn: Geh zur Seite.' },
    shooter: { name: 'Werfer', what: 'Hält Abstand und wirft langsame Kugeln.', tip: 'Seine Kugeln sind langsam: Lauf quer.' },
    elite: { name: 'Elite', what: 'Zäh. Wirft Kugeln im Kreis.', tip: 'Sie wirft Kugeln im Kreis: Geh durch die Lücke.' },
    ram: { name: 'Rammbock', what: `Boss in Welle ${bosses[0]}. Rast durchs Feld, ruft Schwärme, wirft Kugeln.`, tip: 'Geh aus seiner Bahn. Seine Kugeln sind langsam: Lauf durch eine Lücke.' },
    anticore: { name: 'Gegen-Kern', what: `Boss in Welle ${bosses[1]}. Wirft eine Spirale, der Rahmen rückt nach innen.`, tip: 'Lauf mit der Spirale mit.' },
  },
  cores: {
    prisma: { name: 'Prisma', plus: `+${core('prisma').hp} Leben.`, minus: 'Kein Nachteil.' },
    magnet: { name: 'Magnet', plus: `${pct(core('magnet').collect)} Sammelradius.`, minus: `${pct(core('magnet').dmg)} Schaden.` },
    pendel: { name: 'Pendel', plus: 'Beginnt mit Pendler ★★.', minus: `Alle anderen: ${pct(core('pendel')['dmg@bounce'])} Schaden.` },
    bank: { name: 'Bankhaus', plus: `Mehr Zinsen: 1 je ${E.interestPer - core('bank').interestPer} Licht, bis ${E.interestCap + core('bank').interestCap}.`, minus: `Nur ${C.cores.bank.slots} Plätze, ${pct(core('bank').dmg)} Schaden.` },
    spiegel: { name: 'Spiegel', plus: `Läufer und Spurleger: ${pct(core('spiegel')['dmg@bounce'])} Schaden.`, minus: `Kein Orbiter, kein Pulsar. Alle anderen: ${pct(core('spiegel')['dmg@follow'])} Schaden.` },
    glut: { name: 'Glutkern', plus: 'Du schießt selbst.', minus: `Nur ${C.values.hp.base + core('glut').hp} Leben.` },
  },
  feats: {
    boss: `Überstehe Welle ${C.feats.boss.wave}.`,
    rich: `Sammle ${num(C.feats.rich.light)} Licht in einer Partie.`,
    win: 'Gewinne eine Partie.',
    danger: `Gewinne auf Gefahr ${C.feats.danger.level}.`,
  },
  // One rule per danger level 1–5.
  dangers: [
    `Ab Welle ${C.danger.eliteFrom} kommt in jeder Welle eine Elite dazu.`,
    `Der Shop ist ${num(C.danger.price * 100)} % teurer.`,
    `Gegner sind ${num(C.danger.speed * 100)} % schneller.`,
    `Gegner halten ${num(C.danger.hp * 100)} % mehr aus.`,
    `Welle ${bosses.join(' und ')} bringen einen zweiten Boss.`,
  ],
};

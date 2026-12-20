// Buildings: cost, size, recipes, tower stats and upgrade paths (VISION §5–§6).
// Code-Umbau (Code-Atlas): moved out of config.js; config.js imports it as CONFIG.buildings.
export const BUILDINGS = {
  hq: {
    name: 'Hauptquartier', size: 2, cost: 0, fixed: true,
    depot: { radius: 4, throughput: 6 },
    // Stage II / III (VISION §4), unlocked by research, paid in gold.
    upgrades: [
      { radius: 5, throughput: 10, cost: 80, tech: 'depot2' },
      { radius: 6, throughput: 16, cost: 140, tech: 'depot3' },
    ],
    // Probe „HQ mit Weiche“ (Paket E Scheibe 2, SL 1.1 Punkt 4; only the maps in CONFIG.hqBranches): from stage II the
    // player picks one way for the HQ, three tiers each (the last one is a late sink for spare gold).
    // Leitstelle = a wider, faster network (more land without depots); `reach` = tiles every depot reaches further
    // (CEO 12.12. „Leitstelle mit eigenem Moment“: before, the Leitstelle gave a finished network nothing). Tier I needs
    // no research (QA 09.12.: the choice came at W11 of 15) – early the network still grows, so the Leitstelle pays;
    // late the heavy towers stand, so the Zeughaus pays. Zeughaus = the network stays at radius 4; every
    // online tower except the types in `skip` deals `arms` more damage (share, after armour like the veteran rank).
    // Crossbows are skipped: the Zeughaus pays for a second chain, it must not carry a crossbow-only defence (Rostfluss
    // west bank, measured 09.12.).
    branches: [
      { name: 'Leitstelle', icon: '⇄', desc: 'Weiter und schneller. Jedes Depot reicht weiter.', tiers: [
        { radius: 5, throughput: 10, reach: 1, cost: 80, tech: null },
        { radius: 6, throughput: 16, reach: 1, cost: 140, tech: 'depot2' },
        { radius: 7, throughput: 22, reach: 2, cost: 320, tech: 'depot2' },
      ] },
      { name: 'Zeughaus', icon: '✦', desc: 'Schwere Türme (alle außer der Armbrust) treffen härter. Das Netz bleibt klein.', skip: ['crossbow'], tiers: [
        { radius: 4, throughput: 8, arms: 0.15, cost: 80, tech: null },
        { radius: 4, throughput: 10, arms: 0.3, cost: 140, tech: 'depot2' },
        { radius: 4, throughput: 12, arms: 0.45, cost: 320, tech: 'depot2' },
      ] },
    ],
    storageCap: 200,
    storageCapTech: 400, // with research "Lagerhaus"
    startStock: { bolts: 30 },
    // SL-056 map 9 „Vorposten“: a second, small HQ (b.outpost) – own store, small radius, stages like a depot.
    outpost: { name: 'Vorposten', plate: 'V', radius: 3, throughput: 4, storageCap: 80, startStock: { bolts: 20 } },
  },
  depot: {
    name: 'Depot', short: 'Depot', size: 1, cost: 40, category: 'logistik',
    // store (Gesellschafter 07.12., „Depots speichern“): units of each ammo good the depot keeps for its towers
    depot: { radius: 3, throughput: 4, store: 12 },
    upgrades: [
      { radius: 4, throughput: 8, store: 24, cost: 50, tech: 'depot2' },
      { radius: 5, throughput: 14, store: 40, cost: 90, tech: 'depot3' },
    ],
    // Probe „Depot mit Weiche“ (Paket E, SL 1.1 Punkt 4; only the maps in CONFIG.depotBranches): from stage II the
    // player picks one way for this depot. Umschlag = wider and faster in the wave, small store. Arsenal = big store
    // for its towers (fills in quiet time), the network stays small. Both tiers need „Depot II“ only.
    branches: [
      { name: 'Umschlag', icon: '⇄', desc: 'Weiter und schneller. Das Lager bleibt klein.', tiers: [
        { radius: 4, throughput: 10, store: 12, cost: 50, tech: 'depot2' },
        { radius: 5, throughput: 16, store: 12, cost: 90, tech: 'depot2' },
      ] },
      { name: 'Arsenal', icon: '▦', desc: 'Großes Lager für die Türme hier. Das Netz bleibt klein.', tiers: [
        // Balance 10.12. („Arsenal hat fast keinen Moment“): throughput 5/6 → 8/10 – below the old stages II/III the
        // chain starved at a tower cluster in the wave (tests/arsenal-try.mjs). Now Arsenal carries the early call.
        { radius: 3, throughput: 8, store: 48, cost: 50, tech: 'depot2' },
        { radius: 3, throughput: 10, store: 64, cost: 90, tech: 'depot2' }, // CEO 09.12.: 96 filled too slowly for an early call
      ] },
    ],
    hint: 'Erweitert das Netz um 3 Felder',
  },
  sawmill: {
    name: 'Sägewerk', short: 'Sägewerk', size: 1, cost: 30, category: 'rohstoffe',
    terrain: 'forest',
    recipe: { in: {}, out: { wood: 1 }, time: 3 },
    outCap: 6,
    hint: 'Nur auf Wald. 1 Holz pro 3 s',
  },
  boltshop: {
    name: 'Bolzenwerkstatt', short: 'Werkstatt', size: 1, cost: 45, category: 'verarbeitung',
    recipe: { in: { wood: 1 }, out: { bolts: 3 }, time: 2 },
    inCap: { wood: 4 },
    outCap: 12,
    hint: '1 Holz → 3 Bolzen',
  },
  crossbow: {
    name: 'Armbrust', short: 'Armbrust', size: 1, cost: 50, category: 'tuerme',
    tower: { range: 3.2, interval: 0.55, damage: 7, ammo: 'bolts', ammoPerShot: 1 },
    inCap: { bolts: 20 },
    hint: '1 Bolzen pro Schuss',
    // Upgrade paths (VISION §6). Each tier changes stats: add (+), mul (×), set (=).
    paths: [
      { name: 'Präzision', tiers: [
        { name: 'Langer Lauf', cost: 25, desc: 'Reichweite +0,8 Felder. Schaden +35 %.', add: { range: 0.8 }, mul: { damage: 1.35, ammoPerShot: 1.35 } },
        { name: 'Durchschlag', cost: 60, desc: 'Ignoriert 4 Panzerung. Schaden +2, dann +25 %.', add: { pierce: 4, damage: 2 }, mul: { damage: 1.25, ammoPerShot: 1.25 } },
        { name: 'Scharfschütze', cost: 260, desc: 'Reichweite 7,5 Felder, 30 Schaden. Langsamer, 2 Bolzen pro Schuss.', set: { range: 7.5, damage: 30, interval: 1.3, ammoPerShot: 2 } },
      ] },
      { name: 'Kadenz', tiers: [
        { name: 'Doppelmagazin', cost: 20, desc: 'Schießt 67 % schneller.', mul: { interval: 0.6 } },
        { name: 'Dreifachlauf', cost: 25, desc: 'Schießt noch einmal 54 % schneller.', mul: { interval: 0.65 } },
        { name: 'Bolzenhagel', cost: 240, desc: 'Trifft 3 Gegner pro Schuss. 1 Bolzen je Treffer.', set: { multi: 3 } },
      ] },
    ],
  },
  // --- Chain B (VISION §5), unlocked by research "chainB" ---
  mine: {
    name: 'Erzmine', short: 'Mine', size: 1, cost: 40, category: 'rohstoffe', tech: 'chainB',
    terrain: 'ore',
    recipe: { in: {}, out: { ore: 1 }, time: 3 },
    outCap: 6,
    hint: 'Nur auf Erzader. 1 Erz pro 3 s',
  },
  colliery: {
    name: 'Zeche', short: 'Zeche', size: 1, cost: 40, category: 'rohstoffe', tech: 'chainB',
    terrain: 'coal',
    recipe: { in: {}, out: { coal: 1 }, time: 3 },
    outCap: 6,
    hint: 'Nur auf Kohleflöz. 1 Kohle pro 3 s',
  },
  smelter: {
    name: 'Schmelze', short: 'Schmelze', size: 1, cost: 55, category: 'verarbeitung', tech: 'chainB',
    recipe: { in: { ore: 1, coal: 1 }, out: { iron: 1 }, time: 3 },
    inCap: { ore: 4, coal: 4 },
    outCap: 6,
    hint: '1 Erz + 1 Kohle → 1 Eisen',
  },
  foundry: {
    name: 'Gießerei', short: 'Gießerei', size: 1, cost: 55, category: 'verarbeitung', tech: 'chainB',
    recipe: { in: { iron: 1 }, out: { grenades: 2 }, time: 3 },
    inCap: { iron: 4 },
    outCap: 8,
    hint: '1 Eisen → 2 Granaten',
  },
  mortar: {
    name: 'Dampfmörser', short: 'Mörser', size: 1, cost: 90, category: 'tuerme', tech: 'chainB',
    // Area damage after a short flight; cannot hit enemies closer than minRange.
    tower: {
      range: 5, minRange: 1.6, interval: 2, damage: 30, splash: 1.2, flight: 0.8,
      ammo: 'grenades', ammoPerShot: 1, ground: true,
    },
    inCap: { grenades: 8 },
    hint: '1 Granate pro Schuss. Flächenschaden, nicht im Nahbereich',
    paths: [
      { name: 'Sprengkraft', tiers: [
        { name: 'Große Ladung', cost: 40, desc: 'Trefferfläche +0,4 Felder. Schaden +40 %.', add: { splash: 0.4 }, mul: { damage: 1.4, ammoPerShot: 1.4 } },
        { name: 'Splitter', cost: 80, desc: 'Schaden +12, dann +30 %. Ignoriert 2 Panzerung.', add: { damage: 12, pierce: 2 }, mul: { damage: 1.3, ammoPerShot: 1.3 } },
        { name: 'Großkaliber', cost: 320, desc: 'Schaden ×3 gegen alles. Langsamer, 2 Granaten pro Schuss.', mul: { damage: 3 }, set: { interval: 2.5, ammoPerShot: 2 } },
      ] },
      { name: 'Taktik', tiers: [
        { name: 'Rauch', cost: 25, desc: 'Getroffene Gegner laufen 2 s lang 40 % langsamer.', set: { slow: 0.6, slowTime: 2 } },
        { name: 'Haftminen', cost: 30, desc: 'Jede Granate lässt eine Mine auf dem Pfad liegen. Sie zündet beim nächsten Gegner.', effect: 'Minen auf dem Pfad', set: { mine: 1 } },
        { name: 'Sperrfeuer', cost: 280, desc: 'Schießt doppelt so schnell.', mul: { interval: 0.5 } },
      ] },
    ],
  },
  // --- Chain C (VISION §5), unlocked by research "chainC" ---
  pump: {
    name: 'Ölpumpe', short: 'Pumpe', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainC',
    terrain: 'oil',
    recipe: { in: {}, out: { oil: 1 }, time: 3 },
    outCap: 6,
    hint: 'Nur auf Ölquelle. 1 Öl pro 3 s',
  },
  refinery: {
    name: 'Raffinerie', short: 'Raffinerie', size: 1, cost: 60, category: 'verarbeitung', tech: 'chainC',
    recipe: { in: { oil: 1 }, out: { fireoil: 4 }, time: 4 },
    inCap: { oil: 4 },
    outCap: 12,
    hint: '1 Öl → 4 Brandöl',
  },
  flamer: {
    name: 'Flammenwerfer', short: 'Flamme', size: 1, cost: 75, category: 'tuerme', tech: 'chainC',
    // Cone of fire: hits every ground enemy in the cone and sets it on fire (damage over time).
    tower: {
      // burnDps 8 → 12 (SL-Lead 12.12., Mauritz 07.12.: „nie Flammenwerfer“; tests/flamer-try.mjs): Vorposten kept
      // apart with flamers 7 → 14 ♥ (linked 16 ♥), flamer 35 → 41 damage per gold (crossbow 53).
      range: 2.3, interval: 0.3, damage: 2, cone: 1.05, burnDps: 12, burnTime: 2,
      ammo: 'fireoil', ammoPerShot: 0.25, ground: true,
    },
    inCap: { fireoil: 12 },
    hint: '1 Brandöl pro 4 Stöße. Kurze Reichweite, setzt Gegner in Brand',
    paths: [
      { name: 'Glut', tiers: [
        { name: 'Langes Brennen', cost: 45, desc: 'Gegner brennen 4 s statt 2 s. Schaden und Brand +25 %.', add: { burnTime: 2 }, mul: { damage: 1.25, burnDps: 1.25, ammoPerShot: 1.25 } },
        { name: 'Brandpfütze', cost: 90, desc: 'Hinterlässt brennende Pfützen auf dem Pfad. Schaden und Brand +45 %.', set: { puddle: 1 }, mul: { damage: 1.45, burnDps: 1.45, ammoPerShot: 1.45 } },
        { name: 'Inferno', cost: 280, desc: 'Brand macht dreifachen Schaden.', mul: { burnDps: 3 } },
      ] },
      { name: 'Druck', tiers: [
        { name: 'Hochdruck', cost: 25, desc: 'Reichweite +0,8 Felder.', add: { range: 0.8 } },
        { name: 'Panzerbrecher', cost: 50, desc: 'Ignoriert Panzerung, auch beim Brennen.', add: { pierce: 10 } },
        { name: 'Feuerwalze', cost: 260, desc: 'Doppelt so breiter Kegel, Schaden +4, Reichweite +0,5.', mul: { cone: 2 }, add: { damage: 4, range: 0.5 } },
      ] },
    ],
  },
  // Chain E: salt becomes acid ammunition (Salzküste, Hafenfestung). Paket B 08.12. (Mauritz: „Turm nicht stark für Aufwand“):
  // the acid works needs no coal any more (2 buildings + sprayer), the sprayer costs 80 (was 95) and acid eats armour on
  // both maps. More acid damage (acidDps 7–9) was measured too: the beetle waves of Salzküste then ask nothing (choice-waves).
  saline: { name: 'Saline', short: 'Saline', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainE', maps: ['salzkueste', 'hafenfestung'], coastal: true,
    recipe: { in: {}, out: { salt: 1 }, time: 3 }, outCap: 6, hint: 'Am Wasser. 1 Salz pro 3 s' },
  acidworks: { name: 'Säurewerk', short: 'Säurewerk', size: 1, cost: 70, category: 'verarbeitung', tech: 'chainE', maps: ['salzkueste', 'hafenfestung'],
    recipe: { in: { salt: 1 }, out: { acid: 4 }, time: 4 }, inCap: { salt: 4 }, outCap: 12, hint: '1 Salz → 4 Säure' },
  acidSprayer: { name: 'Säurewerfer', short: 'Säure', size: 1, cost: 80, category: 'tuerme', tech: 'chainE', maps: ['salzkueste', 'hafenfestung'],
    tower: { range: 2.5, interval: 0.4, damage: 1, cone: 1.15, acidDps: 6, acidTime: 3, ammo: 'acid', ammoPerShot: 0.25, ground: true },
    inCap: { acid: 12 }, hint: '1 Säure pro 4 Stöße. Flächenschaden über Zeit; frisst Panzer',
    paths: [
      { name: 'Ätzung', tiers: [
        { name: 'Länger ätzen', cost: 45, desc: 'Säure wirkt 2 s länger.', add: { acidTime: 2 } },
        { name: 'Starke Säure', cost: 90, desc: 'Ätzschaden +50 %.', mul: { acidDps: 1.5 } },
        { name: 'Konzentrat', cost: 260, desc: 'Ätzschaden verdoppelt.', mul: { acidDps: 2 } },
      ] },
      { name: 'Düse', tiers: [
        { name: 'Weiter Sprühstrahl', cost: 35, desc: 'Reichweite +0,6 Felder.', add: { range: 0.6 } },
        { name: 'Breiter Sprühstrahl', cost: 70, desc: 'Kegel 50 % breiter.', effect: 'Breiterer Kegel', mul: { cone: 1.5 } },
        { name: 'Küstennebel', cost: 260, desc: 'Reichweite +0,5 und Kegel 50 % breiter.', add: { range: 0.5 }, mul: { cone: 1.5 } },
      ] },
    ] },
  // Chain F (Kapitel III, probe on map 11 „Frostsee“): gas from under the ice + iron become shrapnel (flak shells).
  // The flak hits only flyers – a strong answer to the air waves, useless on the ground (a real choice).
  gaswell: { name: 'Gasbohrung', short: 'Gasbohrung', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainF', maps: ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'], coastal: true,
    coastalText: 'Nur am Eis baubar',
    recipe: { in: {}, out: { gas: 1 }, time: 3 }, outCap: 6, hint: 'Am Eis. 1 Gas pro 3 s' },
  flakworks: { name: 'Flakwerk', short: 'Flakwerk', size: 1, cost: 70, category: 'verarbeitung', tech: 'chainF', maps: ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'],
    recipe: { in: { gas: 1, iron: 1 }, out: { flak: 4 }, time: 4 }, inCap: { gas: 4, iron: 4 }, outCap: 12, hint: '1 Gas + 1 Eisen → 4 Schrapnell' },
  flak: { name: 'Flak', short: 'Flak', size: 1, cost: 90, category: 'tuerme', tech: 'chainF', maps: ['frostsee', 'eisgang', 'gletscher', 'nordlager', 'polarnacht'],
    // burst: radius of the air burst around the target (tiles), hits every flyer inside. air: hits only flyers.
    tower: { range: 4.5, interval: 1, damage: 16, burst: 1.1, pierce: 2, ammo: 'flak', ammoPerShot: 1, air: true },
    inCap: { flak: 8 }, hint: '1 Schrapnell pro Schuss. Trifft nur Flieger, die aber alle im Umkreis',
    paths: [
      { name: 'Zünder', tiers: [
        { name: 'Zeitzünder', cost: 40, desc: 'Sprengradius +0,4 Felder. Schaden +25 %.', add: { burst: 0.4 }, mul: { damage: 1.25 } },
        { name: 'Splitterhülle', cost: 80, desc: 'Schaden +40 %. Ignoriert 2 weitere Panzerung.', add: { pierce: 2 }, mul: { damage: 1.4 } },
        { name: 'Großflak', cost: 280, desc: 'Schaden ×2,2, Sprengradius +0,4. Langsamer.', add: { burst: 0.4 }, mul: { damage: 2.2 }, set: { interval: 1.4 } },
      ] },
      { name: 'Lafette', tiers: [
        { name: 'Drehlafette', cost: 30, desc: 'Schießt 43 % schneller.', mul: { interval: 0.7 } },
        { name: 'Lange Rohre', cost: 60, desc: 'Reichweite +1,2 Felder.', add: { range: 1.2 } },
        { name: 'Zwillingsrohr', cost: 260, desc: 'Schießt doppelt so schnell.', mul: { interval: 0.5 } },
      ] },
    ] },
  // --- Chain G (Gesellschafter 20.12., „Mehr Ketten“): wood and coal become powder. The mill takes wood from the bolt
  // chain and coal from the iron chain – the player splits both. The cannon shoots straight: its ball flies through
  // every ground enemy in a row (`line` = half width of the row in tiles), so it pays at a straight stretch of the path.
  powdermill: { name: 'Pulvermühle', short: 'Mühle', size: 1, cost: 60, category: 'verarbeitung', tech: 'chainG', maps: ['eisenkessel'],
    recipe: { in: { wood: 1, coal: 1 }, out: { powder: 2 }, time: 4 }, inCap: { wood: 4, coal: 4 }, outCap: 8, hint: '1 Holz + 1 Kohle → 2 Pulver' },
  cannon: { name: 'Kanone', short: 'Kanone', size: 1, cost: 100, category: 'tuerme', tech: 'chainG', maps: ['eisenkessel'],
    tower: { range: 6, interval: 2.4, damage: 26, line: 0.45, pierce: 2, ammo: 'powder', ammoPerShot: 1, ground: true },
    inCap: { powder: 6 }, hint: '1 Pulver pro Schuss. Die Kugel fliegt gerade durch alle Gegner in einer Reihe',
    paths: [
      { name: 'Kaliber', tiers: [
        { name: 'Schwere Kugel', cost: 45, desc: 'Schaden +40 %.', mul: { damage: 1.4 } },
        { name: 'Hartkern', cost: 90, desc: 'Schaden +25 %. Ignoriert 3 weitere Panzerung.', add: { pierce: 3 }, mul: { damage: 1.25 } },
        { name: 'Belagerungsrohr', cost: 300, desc: 'Schaden ×2,5. Langsamer, 2 Pulver pro Schuss.', mul: { damage: 2.5 }, set: { interval: 3, ammoPerShot: 2 } },
      ] },
      { name: 'Drill', tiers: [
        { name: 'Schnellladen', cost: 40, desc: 'Schießt 25 % schneller.', mul: { interval: 0.8 } },
        { name: 'Langes Rohr', cost: 70, desc: 'Reichweite +1,5 Felder.', add: { range: 1.5 } },
        { name: 'Kettenkugel', cost: 280, desc: 'Die Kugel trifft eine doppelt so breite Reihe.', mul: { line: 2 } },
      ] },
    ] },
  // --- Chain D (VISION §5), unlocked by research "chainD" ---
  coppermine: {
    name: 'Kupfermine', short: 'Kupfermine', size: 1, cost: 45, category: 'rohstoffe', tech: 'chainD',
    terrain: 'copper',
    recipe: { in: {}, out: { copper: 1 }, time: 3 },
    outCap: 6,
    hint: 'Nur auf Kupferader. 1 Kupfer pro 3 s',
  },
  winder: {
    name: 'Wickelei', short: 'Wickelei', size: 1, cost: 60, category: 'verarbeitung', tech: 'chainD',
    recipe: { in: { copper: 1, coal: 1 }, out: { coils: 1 }, time: 3 },
    inCap: { copper: 4, coal: 4 },
    outCap: 6,
    hint: '1 Kupfer + 1 Kohle → 1 Spule',
  },
  tesla: {
    name: 'Tesla-Spule', short: 'Tesla', size: 1, cost: 100, category: 'tuerme', tech: 'chainD',
    // Chain lightning: hits the target, then jumps to `chain` more enemies (air too).
    tower: {
      range: 3.2, interval: 1, damage: 14, chain: 2, shieldMul: 2,
      ammo: 'coils', ammoPerShot: 1 / 6,
    },
    inCap: { coils: 6 },
    hint: '1 Spule pro 6 Entladungen. Kettenblitz, doppelter Schaden an Schilden',
    paths: [
      { name: 'Kette', tiers: [
        { name: 'Weiter Sprung', cost: 40, desc: 'Der Blitz springt 2 Gegner weiter.', add: { chain: 2 } },
        { name: 'Kettenreaktion', cost: 80, desc: 'Der Blitz springt noch 2 Gegner weiter. Schaden +30 %.', add: { chain: 2 }, mul: { damage: 1.3, ammoPerShot: 1.3 } },
        { name: 'Gewitterturm', cost: 300, desc: 'Schaden ×2, Reichweite +1, noch 4 Sprünge mehr.', mul: { damage: 2 }, add: { range: 1, chain: 4 } },
      ] },
      { name: 'Überladung', tiers: [
        { name: 'Betäubung', cost: 35, desc: 'Getroffene Gegner bleiben 0,4 s stehen.', set: { stun: 0.4 } },
        { name: 'Schildbrecher', cost: 40, desc: 'Vierfacher Schaden an Schilden. Ignoriert 4 Panzerung.', set: { shieldMul: 4 }, add: { pierce: 4 } },
        { name: 'Überlast-Puls', cost: 300, desc: 'Jede Entladung trifft auch alle Gegner um das Ziel (1,5 Felder).', effect: 'Trifft alle um das Ziel', set: { pulse: 1 } },
      ] },
    ],
  },
  signal: {
    name: 'Signalturm', short: 'Signal', size: 1, cost: 80, category: 'tuerme', tech: 'signal',
    support: { radius: 3, rangeBonus: 0.15 }, // towers within radius get +15 % range
    hint: 'Türme im Umkreis von 3 Feldern: +15 % Reichweite. Braucht keine Munition',
  },
  // SL-014 (VISION §6): maintains the towers in its radius with iron. A tower is served only by
  // the nearest hall in reach. 1 iron lasts ironSeconds of wave time (only while it serves a tower).
  // Modes: interval / rate (fires faster) and ammo per shot × ammo.
  // SL-036 (Balance 2026-12-02): cost 90 → 60 and research 110 → 60 FP – before, the hall came too late
  // to pay off in the campaign (Eisenkessel BOTH_E + 2 halls Sparbetrieb: 90/110 N W12, 60/60 S 15 ♥, no halls S 13 ♥).
  servicehall: {
    name: 'Wartungshalle', short: 'Wartung', size: 1, cost: 60, category: 'tuerme', tech: 'service',
    support: { radius: 3 },
    service: {
      ironSeconds: 30,
      modes: {
        // rapid: more shots, each needs less ammo (ammo per minute stays the same: 1.25 × 0.8 = 1).
        rapid: { name: 'Schnellfeuer', rate: 1.25, ammo: 0.8, desc: '+25 % Feuerrate. Die Türme brauchen dafür nicht mehr Munition pro Minute.' },
        save: { name: 'Sparbetrieb', ammo: 0.7, desc: '−30 % Munition pro Schuss. Die Feuerrate bleibt gleich.' },
      },
      order: ['rapid', 'save'], // first = mode of a new hall
    },
    inCap: { iron: 4 },
    hint: 'Wirkt auf Türme im Umkreis von 3 Feldern. Braucht 1 Eisen pro 30 s Welle',
  },
  lab: {
    name: 'Labor', short: 'Labor', size: 1, cost: 60, category: 'logistik',
    // Consumes one unit per cycle; better goods give more research points (VISION §8).
    // Order = preference: the lab uses the best good it has in stock.
    lab: { time: 3, fp: { coils: 4, iron: 3, fireoil: 2, bolts: 1 } },
    inCap: { bolts: 10, iron: 4, fireoil: 6, coils: 3 },
    hint: '1 Bolzen → 1 FP, Brandöl → 2, Eisen → 3, Spule → 4, je 3 s',
  },
};

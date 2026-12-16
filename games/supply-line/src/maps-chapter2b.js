import { SWITCHES } from './switches.js';
// Chapter II, maps 8–10 (SL-055 … SL-057, CODEX SLC-032 … SLC-034; FEEDBACK 2026-12-04 01:30: Claude builds 8–10,
// Codex 6–7 in maps-chapter2.js). Same shape as CONFIG.maps entries; English texts in CHAPTER_2B_EN.

export const CHAPTER_2B = {
  // Map 8: the new idea is finite resource fields (src/sim/reserves.js). Every field holds deplete[kind] units
  // per tile. The small forests next to the HQ run dry around wave 5–7; the big fields lie far out, behind or
  // between the path lanes. The network has to wander, and worked-out extractors are torn down for a refund.
  // Own face (SL 1.1 Punkt 7, 08.12.): an old open-pit mine. The enemies come down its terraces – a staircase from
  // the top left to the bottom right (5 steps) – then walk back west along the pit floor (row 22) and leave at the
  // bottom left. The HQ stands in the valley below the steps; a flooded pit (Grubensee) lies up on the right.
  ausgeschoepft: {
    name: 'Ausgeschöpft',
    blurb: 'Ein alter Tagebau. Die Gegner steigen die Stufen hinab. Jedes Feld gibt nur eine bestimmte Menge her, die großen Vorkommen liegen weit draußen.',
    idea: 'Neu: Versiegende Vorkommen',
    biome: 'mountain',
    cols: 40,
    rows: 26,
    path: [[-1, 1], [9, 1], [9, 6], [17, 6], [17, 11], [25, 11], [25, 16], [33, 16], [33, 22], [4, 22], [4, 26]],
    hq: { col: 11, row: 9 },
    // QA-Spaß 08.12.: the benches of the pit (slopeview.js) – the rows of the path treads above.
    terraces: [1, 6, 11, 16, 22],
    camera: { col: 15, row: 11 },
    // Units per tile of a field (reserves.js). A 2×2 forest holds 4 × deplete.forest wood.
    deplete: { forest: 40, ore: 45, coal: 45, oil: 60, copper: 45 },
    // SL-053 (since 05.12. on every campaign map): ranks and Verbund also in classic and endless matches on this map.
    veterans: true,
    bonds: true,
    resources: {
      // Near the HQ: small forests (run dry first). Far out: above the steps (behind the path), west, in the
      // pocket below the fourth step and under the pit floor.
      forest: [[8, 10, 2, 2], [13, 8, 2, 1], [21, 1, 4, 4], [0, 12, 3, 4], [19, 17, 4, 3], [10, 23, 5, 2], [34, 6, 4, 4]],
      ore: [[20, 8, 2, 2], [28, 18, 2, 3]],
      coal: [[14, 14, 2, 2], [1, 18, 2, 3]],
      // Chains C and D only outside the campaign (classic and endless use all chains).
      oil: [[36, 23, 2, 2]],
      copper: [[22, 23, 3, 2]],
      // The flooded pit (no carrier crosses it).
      water: [[28, 2, 6, 4]],
    },
    where: {
      forest: 'neben dem HQ',
      chainB: 'Erz liegt oben hinter der zweiten Stufe, Kohle unten im Tal. Größere Vorkommen liegen rechts unten in der Tasche und links unten.',
      chainC: 'Die Ölquelle liegt rechts unten unter der Grubensohle.',
      chainD: 'Kupfer liegt unten in der Mitte unter der Grubensohle. Die Wickelei braucht auch Kohle.',
    },
    wonTip: 'Das Tal ist ausgeschöpft, aber es hält. Dein Netz ist mit dem Nachschub gewandert.',
    campaign: {
      // Säule 1, Leiter (06.12.): 1.0 → 0.97. Map 8 was the tightest of chapter II (main bot loses at enemy HP × 1.05).
      hp: 0.88, // v0.255 (own shape, staircase: no tower sees two lanes): 0.93 → 0.88 (bot 18 ♥; 0.91 → 8 ♥, 0.93 → 3 ♥)
      startTech: ['chainB'],
      waves: [
        // SL-052 probe „Störsender“ from wave 10: carriers near it stand still (sim/jammer.js).
        // The network wanders to far fields here, and its long ways cross the path lanes.
        // Ernte 08.12. („Keine Welle ohne Wahl“, tests/choice-map.mjs): W7 a swarm mass (more crossbows or „Kadenz“), W9 a
        // beetle column („Durchschlag“ or tiers), W11/W12 mortars against beetles and jammers, W14 flyers (mortars miss them).
        1, 2, 3, 4, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6, { wave: 7, add: [['swarm', 30, 0.1, 6]] },
        { wave: 8, add: [['shield', 3, 1.6, 8]] }, { wave: 9, add: [['beetle', 11, 1.1, 6]] }, { wave: 10, add: [['jammer', 3, 2.2, 4]] }, 11,
        { wave: 12, add: [['jammer', 4, 2, 6]] }, 13, { wave: 14, add: [['jammer', 5, 1.8, 4], ['flyer', 9, 0.4, 6]] },
        { wave: 15, add: [['colossus', 2, 14, 24]] },
      ],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve', ...SWITCHES],
      // Third star: at most 4 sawmills at any time – tear down a worked-out sawmill before you build the next.
      challenge: { kind: 'maxBuilt', type: 'sawmill', n: 4, plural: 'Sägewerke' },
      // Karten länger und tiefer (09.12., tests/late-c2.mjs): jammers with beetles (mortars), swarm masses, flyers.
      // Probe „Werk mit Weiche“ (09.12., tests/factory-way.test.js): lateHp 0.7 → 0.85. The main bot that keeps wandering
      // and never upgrades a factory bleeds in the late waves (18 → 3 ♥); with Sparwerk on its works from wave 12 it
      // holds 17 ♥, with Tempo the fields run dry sooner and it loses W18.
      lateHp: 0.85, late: [null, [['jammer', 4, 2, 4], ['beetle', 5, 1.4, 8]], null, [['swarm', 30, 0.12, 6]],
        [['flyer', 10, 0.4, 6], ['jammer', 3, 2, 4]], null, [['beetle', 8, 1, 6], ['jammer', 5, 1.8, 4]]],
      learn: [
        {
          id: 'reserves', opens: [], when: { built: 'sawmill' }, locked: 'Kommt mit deinem ersten Sägewerk.',
          title: 'Neu: Versiegende Vorkommen', icon: 'sawmill',
          text: 'Jedes Feld hat einen Vorrat. Die Zahl auf dem Feld zeigt, wie viel es noch hergibt. Bei 0 steht das Werk still.',
          tipHead: 'So geht’s:',
          tip: 'Baue rechtzeitig Depots zu den großen Feldern. Reiß leere Werke ab, dann bekommst du Gold zurück.',
        },
        {
          // SL-052 probe: the net enemy of this map.
          id: 'jammer', opens: [], when: { after: 9 }, locked: 'Kommt nach Welle 9.',
          title: 'Neu: Störsender', icon: 'jammer',
          text: 'Der Störsender läuft den Pfad entlang und macht ein Funkloch. Im violetten Kreis um ihn (3 Felder) stehen deine Träger still.',
          tipHead: 'So geht’s:',
          tip: 'Vor der Welle zeigt die Karte die Wege im Funkloch violett. Führe sie abseits vom Pfad, oder fülle die Magazine vorher: Ein voller Turm hält das Funkloch aus.',
        },
        {
          // Probe „Werk mit Weiche“ (Paket E Scheibe 3): only on this map (CONFIG.factoryBranches).
          id: 'factoryWay', opens: [], when: { after: 6 }, locked: 'Kommt nach Welle 6.',
          title: 'Probe: Werk mit Weiche', icon: 'boltshop',
          text: 'Werkstätten und Hütten haben hier zwei Ausbauwege. Tempo: Das Werk arbeitet schneller und braucht mehr Rohstoff. Sparwerk: Jeder 3. Durchlauf (Stufe III: jeder 2.) braucht keinen Rohstoff.',
          tipHead: 'So geht’s:',
          tip: 'Tippe auf ein Werk. Die Zeile „Hier“ sagt, was jeder Weg an diesem Werk bringt. Wartet das Werk auf Holz, hilft Sparwerk. Läuft es voll, hilft Tempo.',
        },
      ],
    },
  },

  // Map 9: the new idea is a second, small HQ (Vorposten, CONFIG.buildings.hq.outpost) in the east, between the two
  // middle lanes. The path passes the Vorposten first and the HQ last. Wood lies at both, ore only in the west, coal
  // only at the Vorposten: two chain-A networks run on their own, grenades need ore and coal in one network – 5 depots.
  // QA 08.12. (two networks were a late dead end from W14): oil lies at the HQ and chain C is open from the start –
  // the networks kept apart answer the beetles with flamers in the west („Panzerbrecher“).
  vorposten: {
    name: 'Vorposten',
    blurb: 'Dein HQ steht im Westen, ein kleiner Vorposten im Osten. Halte die Netze getrennt (Öl an beiden: Flammenwerfer) oder verbinde sie teuer (Erz und Kohle: Granaten).',
    idea: 'Neu: Zweites HQ',
    biome: 'coast',
    cols: 40,
    rows: 26,
    path: [[40, 6], [29, 6], [29, 20], [20, 20], [20, 4], [11, 4], [11, 18], [-1, 18]],
    hq: { col: 5, row: 10 },
    outpost: { col: 23, row: 10 },
    camera: { col: 15, row: 11 },
    resources: {
      forest: [[2, 6, 3, 3], [25, 7, 3, 3], [14, 8, 3, 3], [33, 9, 3, 3], [6, 20, 3, 2], [31, 23, 3, 2]],
      ore: [[7, 14, 2, 2]],
      coal: [[25, 13, 2, 2]],
      // SL-Lead 15.12.: a small oil well next to the Vorposten – the networks kept apart answer armour in the east too.
      oil: [[2, 12, 2, 2], [22, 13, 2, 1]],
      copper: [[37, 1, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ und neben dem Vorposten',
      chainB: 'Erz liegt beim HQ im Westen, Kohle beim Vorposten. Für Granaten brauchst du beides in einem Netz.',
      chainC: 'Eine Ölquelle liegt neben dem HQ, eine kleine neben dem Vorposten. Brandöl geht in jedem Netz ohne Verbindung.',
      chainD: 'Kupfer liegt oben rechts am Eingang.',
    },
    wonTip: 'Beide Lager halten. Dein Nachschub reicht von einem Ende der Karte zum anderen.',
    campaign: {
      hp: 1.15, // CEO 05.12.: ranks + Verbund everywhere, 1.0 × 1.15 (bots: link 17 ♥, two networks 17 ♥, challenge 12 ♥)
      startTech: ['chainB', 'chainC'],
      // SL-052 probe: saboteurs from wave 7. They stop where a depot link crosses the path (cols 11 and 20 between
      // HQ and Vorposten) and cut it for a while. A linked network pays with guarded crossings.
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 4, 1.2, 8]] }, 5, { wave: 6, add: [['beetle', 2, 2.4, 8]] },
        { wave: 7, add: [['saboteur', 3, 2.5, 4]] },
        // SL-052 probe „Sappeur“ from wave 10: it drills into the first depot near the path (sim/sapper.js).
        // Ernte 08.12. („Keine Welle ohne Wahl“, tests/choice-map.mjs): beetles in W10, W12 and W14 (crossbows alone
        // bounce off: tiers or mortars), then the boss wave asks for one more crossbow.
        { wave: 8, add: [['shield', 4, 1.6, 8]] }, { wave: 9, add: [['saboteur', 4, 2.2, 2]] },
        { wave: 10, add: [['sapper', 2, 3, 6], ['beetle', 4, 2, 6]] }, { wave: 11, add: [['saboteur', 5, 2, 6]] },
        { wave: 12, add: [['sapper', 3, 2.6, 4], ['beetle', 4, 1.4, 6]] }, { wave: 13, add: [['saboteur', 6, 1.8, 4]] },
        { wave: 14, add: [['sapper', 3, 2.4, 6], ['beetle', 10, 1.1, 6]] },
        { wave: 15, add: [['colossus', 2, 12, 22], ['saboteur', 4, 2, 10]] },
      ],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve', ...SWITCHES],
      challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' },
      // Karten länger und tiefer (09.12., tests/late-c2.mjs): saboteurs and sappers on the crossings, with armour.
      // The linked network keeps 16 ♥; two networks kept apart pay in the late waves (15 → 7 ♥).
      // SL-Lead 15.12. (late waves with a question, tests/vor-east-try.mjs): standing still from W16 won with 16 ♥ and
      // ~2.900 gold. Now a colossus walks in W19–W21 and the late HP is 1.6: idle from W16 falls W22, the linked network
      // keeps building and holds 16 ♥, two networks with flamers at both HQs 6 ♥ (20 ♥ with the gold spent).
      // Balance 15.12. (lateHp 1.6 → 2.1): from W19 all 15 towers stood on tier 2 and 2.064 gold lay idle. Now the linked
      // network without more builds falls W22, with the gold built (grow) it holds 16 ♥; flamers at both HQs 5 ♥, Easy 30 ♥.
      // 2.0 changes nothing, 2.3 drops the building link to 4 ♥.
      lateHp: 2.1, late: [null, [['saboteur', 5, 2, 4], ['beetle', 4, 1.4, 8]], null, [['sapper', 3, 2.4, 6], ['shield', 6, 1.2, 8]],
        [['saboteur', 6, 1.8, 4], ['swarm', 24, 0.12, 10], ['colossus', 1, 1, 24]], [['colossus', 1, 1, 20]],
        [['sapper', 3, 2.2, 4], ['beetle', 6, 1.1, 6], ['saboteur', 5, 2, 10], ['colossus', 1, 1, 26]]],
      learn: [
        {
          id: 'outpost', opens: [], when: { built: 'crossbow' }, locked: 'Kommt mit deiner ersten Armbrust.',
          title: 'Neu: Vorposten', icon: 'depot',
          text: 'Der Vorposten ist ein kleines zweites HQ mit eigenem Lager. Sein Netz ist klein, du kannst es ausbauen wie ein Depot.',
          tipHead: 'So geht’s:',
          tip: 'Die Gegner kommen zuerst am Vorposten vorbei. Baue dort Sägewerk, Werkstatt und Armbrüste. Verbinde beide Netze, wenn du Erz und Kohle zusammenbringen willst. Ohne Verbindung baust du an beiden Flammenwerfer mit Öl.',
        },
        {
          // SL-052 probe: the first net enemy.
          id: 'saboteur', opens: [], when: { after: 6 }, locked: 'Kommt nach Welle 6.',
          title: 'Neu: Saboteur', icon: 'saboteur',
          text: 'Der Saboteur greift dein Netz an. Er hält an der ersten Depot-Verbindung nahe am Pfad und kappt sie für 50 s. Liegt eine Verbindung nahe am Pfad, zeigt ein violetter Ring vorher, welche. Stelle Türme an der Kreuzung auf Ziel „Netz“.',
          tipHead: 'So geht’s:',
          tip: 'Baue einen Turm dort, wo eine Verbindung den Pfad kreuzt. Stelle sein Ziel auf „Netz“: Dann schießt er zuerst auf Saboteure.',
        },
        {
          // SL-052 probe: the second net enemy.
          id: 'sapper', opens: [], when: { after: 9 }, locked: 'Kommt nach Welle 9.',
          title: 'Neu: Sappeur', icon: 'sapper',
          text: 'Der Sappeur bohrt sich zum ersten Depot nahe am Pfad. Danach gibt das Depot 30 s lang nichts weiter. Ein violetter Ring zeigt vorher, welches.',
          tipHead: 'So geht’s:',
          tip: 'Stelle einen Turm neben das Depot: Der Sappeur steht 4 s still, während er bohrt. Depots 3 Felder vom Pfad sind sicher, decken aber weniger.',
        },
      ],
    },
  },

  // Map 10, finale of chapter II: three fronts. Enemies land at three piers in the west (the harbour) and march
  // east in an S each to their own gate. Lanes every 3 rows: north 1/4/7, middle 10/13/16, south 19/22/25.
  // The HQ sits between the first two middle lanes. A tower on rows 8–9 reaches the north and the middle front,
  // one on rows 17–18 the middle and the south front – the south needs a depot first. Ore lies between the north
  // lanes, coal between the south lanes. The new idea is the challenge: no gate may lose more than n lives
  // (challenge kind maxGateLeak) – the player cannot give up one front.
  hafenfestung: {
    name: 'Hafenfestung',
    blurb: 'Das Finale von Kapitel II: Gegner landen an 3 Stegen, jede Front hat ihr eigenes Tor. Keine Front darf brechen.',
    idea: 'Neu: Drei Fronten und Säure',
    // „Säure zersetzt“ (Spaß-Tor bleibt, CEO 13.12.; rolled out from Salzküste): etched enemies take +40 % damage.
    acidVuln: true,
    biome: 'coast',
    cols: 40,
    rows: 27,
    path: [[-1, 1], [30, 1], [30, 4], [10, 4], [10, 7], [40, 7]],
    fronts: [
      [[-1, 10], [30, 10], [30, 13], [10, 13], [10, 16], [40, 16]],
      [[-1, 19], [30, 19], [30, 22], [10, 22], [10, 25], [40, 25]],
    ],
    hq: { col: 19, row: 11 },
    gateNames: ['Nordtor', 'Mitteltor', 'Südtor'],
    camera: { col: 20, row: 13, rows: [1, 25] },
    piers: [
      { name: 'Nordsteg', short: 'Nord', label: [3, 2.6] },
      { name: 'Mittelsteg', short: 'Mitte', label: [3, 8.4] },
      { name: 'Südsteg', short: 'Süd', label: [3, 17.4] },
    ],
    resources: {
      water: [[0, 0, 2, 27], [2, 17, 12, 2]], // harbour canal (chain E): saltworks stand by the water
      forest: [[15, 11, 2, 2], [23, 11, 2, 2], [12, 2, 3, 1], [26, 23, 3, 1], [33, 3, 3, 2], [4, 5, 3, 2]],
      ore: [[19, 5, 2, 2]], // between the north lanes 4 and 7
      coal: [[19, 20, 2, 2]], // between the south lanes 19 and 22
      oil: [[34, 12, 2, 2]],
      copper: [[5, 14, 2, 2]],
    },
    quays: [[2, 17, 12, 2]], // ART B2: the harbour canal has a quay wall with bollards, the open sea a beach
    fortress: true, // ART AE4: the three gates on the east edge form the fortress (terrainview.js drawFortress)

    where: {
      forest: 'neben dem HQ',
      chainB: 'Erz liegt zwischen den Pfaden der Nordfront, Kohle zwischen den Pfaden der Südfront. Baue Depots nach Norden und nach Süden.',
      chainC: 'Die Ölquelle liegt rechts in der Mittelfront.',
      chainD: 'Kupfer liegt links am Hafen in der Mittelfront, Kohle im Süden.',
      chainE: 'Salz gibt es am Hafenkanal links unter dem HQ, Kohle im Süden.',
    },
    wonTip: 'Die Hafenfestung hält. Alle drei Fronten stehen – Kapitel II ist gewonnen.',
    campaign: {
      // CEO 05.12.: ranks + Verbund everywhere, 0.85 × 1.12 (bots: ALL_H 16 ♥; all wagons through loses W15).
      // Säule 1, Leiter (06.12.): 0.95 → 1.0. The finale of chapter II had the widest reserve of all maps (main bot
      // still won at enemy HP × 1.5); now it is the hardest map of the chapter (tests/ladder-reserve.mjs).
      hp: 1.0,
      startTech: ['chainC', 'chainD', 'chainB', 'chainE'],
      // Boss waves 10, 13 and 15: the group index picks the front (waves.js routeOf, group g → front g mod 3),
      // so the Dampfkoloss of wave 10 takes the middle front past the HQ, the one of wave 13 the middle front too.
      // Probe „Feindlicher Tross“ (04.12.): a supply wagon in waves 4 (north), 8 (south) and two in 12 (north, middle).
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 6, 1.2, 8], ['convoy', 1, 1, 0]] }, 5, { wave: 6, add: [['beetle', 3, 2.4, 8]] }, 7,
        { wave: 8, add: [['shield', 6, 1.6, 8], ['convoy', 1, 1, 0]] }, 9, { wave: 10, add: [['colossus', 1, 1, 20]] }, 11,
        // Ernte 08.12. („Keine Welle ohne Wahl“, tests/choice-map.mjs per front): a beetle column in W12 (one front:
        // a tower there), a shield wall in W14 (mortars or tiers), beetles with the bosses in W15.
        { wave: 12, add: [['convoy', 2, 3, 0], ['beetle', 12, 0.9, 4]] },
        { wave: 13, add: [['colossus', 1, 1, 24]] }, { wave: 14, add: [['shield', 20, 0.5, 4]] },
        { wave: 15, add: [['colossus', 2, 10, 20], ['leviathan', 1, 1, 34, 1], ['beetle', 16, 0.7, 4]] },
      ],
      // Probe „Sturm auf ein Tor“ (QA-Spaß 08.12.: „W16–W21 fragen nichts, das Gold steigt auf 2.696“): late waves
      // send one storm group to one front only (5th field = front: 0 north, 1 middle, 2 south, waves.js routeOf).
      // The preview counts it per front (0 | 0 | 12): the free gold gets a place – which gate do I build up?
      // QA-Spaß 08.12. („der erste Sturm hält ohne Bau, er lehrt nichts“): the first storm hits the north gate and costs
      // 4 ♥ without an answer (Bot ALL_H to W15, then no build); two towers there hold it.
      // „Säure zersetzt“ rolled out (13.12., tests/acid-harbour.test.js): lateHp stays 1.3. ACID_H blind 13 → 15 ♥,
      // every other bot unchanged. 1.4–1.6 would make the rule decide the acid line (with 15 ♥, without 4 ♥ at 1.6),
      // but then one lab costs the main bot the finale (research-switch.test.js: 8–14 ♥) – the map has no reserve.
      lateHp: 1.3, late: [
        null, [['beetle', 34, 0.5, 6, 0]], null, [['shield', 34, 0.4, 6, 0]], [['beetle', 34, 0.45, 6, 1]], null,
        [['beetle', 30, 0.45, 4, 0], ['shield', 30, 0.4, 8, 2]],
      ],
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', ...SWITCHES],
      challenge: { kind: 'maxGateLeak', n: 2 },
      learn: [
        {
          id: 'fronts3', opens: [], when: { built: 'crossbow' }, locked: 'Kommt mit deiner ersten Armbrust.',
          title: 'Neu: Drei Fronten', icon: 'crossbow',
          text: 'Gegner landen an 3 Stegen. Jeder Pfad hat sein eigenes Tor. Die Wellenvorschau zählt die Gegner je Front.',
          tipHead: 'So geht’s:',
          tip: 'Ein Turm zwischen zwei Fronten trifft beide. Die Südfront braucht zuerst ein Depot. Für den dritten Stern darf kein Tor mehr als 2 ♥ verlieren.',
        },
        {
          // Feindlicher Tross (Probe 04.12., since 16.12. also on Eisenkessel): the card comes before the first wagon (wave 4).
          id: 'convoy', opens: [], when: { after: 3 }, locked: 'Kommt nach Welle 3.',
          title: 'Feindlicher Tross', icon: 'convoy',
          text: 'Auch der Gegner hat Nachschub. Ein langsamer Trosswagen fährt mit manchen Wellen. Er kostet kein ♥. Kommt er durch, hat die nächste Welle +10 % Lebenspunkte. Fällt er, bekommst du Gold und 15 Bolzen ins HQ, und die nächste Welle hat −10 %.',
          tipHead: 'So geht’s:',
          tip: 'Stelle Türme am Pfadende auf „Stärkster“. Dann schießen sie auf den Wagen, aber weniger auf die Läufer.',
        },
        {
          // Kette E im Finale (04.12.): salt only by the water (harbour canal or harbour); no coal since 08.12.
          id: 'acid', opens: ['saline', 'acidworks', 'acidSprayer'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          title: 'Neu: Säure am Hafenkanal', icon: 'acidSprayer',
          text: 'Kette E ist frei. Die Saline steht nur am Wasser: am Hafenkanal links unter dem HQ oder am Hafen. Das Säurewerk macht aus Salz Säure.',
          tipHead: 'So geht’s:',
          tip: 'Der Säurewerfer ätzt eine ganze Gruppe. Säure zersetzt: Ein geätzter Gegner hat 3 Panzerung weniger und nimmt 40 % mehr Schaden von jedem Turm. Stelle ihn zwischen die zwei Pfade einer Front, dann trifft er beide.',
        },
        {
          // Probe „Sturm auf ein Tor“ (QA-Spaß 08.12.): the card comes before the first storm (wave 16).
          id: 'storm', opens: [], when: { after: 15 }, locked: 'Kommt nach Welle 15.',
          title: 'Probe: Sturm auf ein Tor', icon: 'beetle',
          text: 'Ab jetzt stürmt in manchen Wellen eine große Gruppe nur ein Tor. Die Wellenvorschau zählt die Gegner je Front, zum Beispiel „2 | 2 | 32“.',
          tipHead: 'So geht’s:',
          tip: 'Sieh vor jeder Welle auf die Zahlen je Front. Baue dein freies Gold an dem Tor, das der Sturm trifft: Mörser oder Armbrüste.',
        },
      ],
    },
  },
};

export const CHAPTER_2B_EN = {
  ausgeschoepft: {
    name: 'Worked Out',
    blurb: 'An old open-pit mine. The enemies come down its steps. Every field yields only so much, the big deposits lie far out.',
    idea: 'New: Fields run dry',
    where: {
      forest: 'next to the HQ',
      chainB: 'Ore lies up behind the second step, coal down in the valley. Bigger deposits lie bottom right in the pocket and bottom left.',
      chainC: 'The oil well lies bottom right below the pit floor.',
      chainD: 'Copper lies bottom centre below the pit floor. The coil works also needs coal.',
    },
    wonTip: 'The valley is worked out, but it holds. Your network moved with the supply.',
    campaign: {
      challenge: { plural: 'sawmills' },
      learn: [{
        locked: 'Comes with your first sawmill.', title: 'New: Fields run dry',
        text: 'Every field has a reserve. The number on the field shows how much it still yields. At 0 the works stop.',
        tipHead: 'How to:', tip: 'Build depots to the big fields in time. Tear down empty works to get gold back.',
      }, {
        locked: 'Comes after wave 9.', title: 'New: Jammer',
        text: 'The jammer walks along the path and makes a radio hole. Inside the violet circle around it (3 tiles) your carriers stand still.',
        tipHead: 'How to:', tip: 'Before the wave the map shows the ways in the radio hole in violet. Run them away from the path, or fill the magazines first: a full tower outlasts the radio hole.',
      }, {
        locked: 'Comes after wave 6.', title: 'Trial: Works with two ways',
        text: 'Workshops and smelters have two upgrade ways here. Speed: the works runs faster and needs more raw goods. Saver: every 3rd run (stage III: every 2nd) needs no raw goods.',
        tipHead: 'How to:', tip: 'Tap a works. The line “Here” says what each way brings at this works. If it waits for wood, Saver helps. If it runs full, Speed helps.',
      }],
    },
  },
  vorposten: {
    name: 'Outpost',
    blurb: 'Your HQ stands in the west, a small outpost in the east. Keep the networks apart (oil at both: flamethrowers) or link them at a cost (ore and coal: shells).',
    idea: 'New: A second HQ',
    where: {
      forest: 'next to the HQ and next to the outpost',
      chainB: 'Ore lies at the HQ in the west, coal at the outpost. Shells need both in one network.',
      chainC: 'One oil well lies next to the HQ, a small one next to the outpost. Fire oil works in each network without a link.',
      chainD: 'Copper lies top right at the entrance.',
    },
    wonTip: 'Both stores hold. Your supply reaches from one end of the map to the other.',
    campaign: {
      challenge: { plural: 'depots' },
      learn: [{
        locked: 'Comes with your first crossbow.', title: 'New: Outpost',
        text: 'The outpost is a small second HQ with its own store. Its network is small; you can upgrade it like a depot.',
        tipHead: 'How to:', tip: 'The enemies pass the outpost first. Build a sawmill, a workshop and crossbows there. Link both networks if you want to bring ore and coal together. Without a link, build flamethrowers with oil at both.',
      }, {
        locked: 'Comes after wave 6.', title: 'New: Saboteur',
        text: 'The saboteur attacks your network. It stops at the first depot link near the path and cuts it for 50 s. If a link lies near the path, a violet ring shows which one first. Set towers at the crossing to target “Net”.',
        tipHead: 'How to:', tip: 'Build a tower where a link crosses the path. Set its target to “Net”: then it shoots saboteurs first.',
      }, {
        locked: 'Comes after wave 9.', title: 'New: Sapper',
        text: 'The sapper drills towards the first depot near the path. After that the depot passes nothing on for 30 s. A violet ring shows which one first.',
        tipHead: 'How to:', tip: 'Put a tower next to the depot: the sapper stands still for 4 s while it drills. Depots 3 tiles from the path are safe but cover less.',
      }],
    },
  },
  hafenfestung: {
    name: 'Harbour Fortress',
    blurb: 'The finale of Chapter II: enemies land at 3 piers, every front has its own gate. No front may break.',
    idea: 'New: Three fronts and acid',
    gateNames: ['North gate', 'Middle gate', 'South gate'],
    piers: [{ name: 'North pier', short: 'North' }, { name: 'Middle pier', short: 'Middle' }, { name: 'South pier', short: 'South' }],
    where: {
      forest: 'next to the HQ',
      chainB: 'Ore lies between the paths of the north front, coal between the paths of the south front. Build depots north and south.',
      chainC: 'The oil well lies on the right inside the middle front.',
      chainD: 'Copper lies on the left at the harbour inside the middle front, coal in the south.',
      chainE: 'Salt comes from the harbour canal below left of the HQ, coal from the south.',
    },
    wonTip: 'The Harbour Fortress holds. All three fronts stand – Chapter II is won.',
    campaign: {
      learn: [{
        locked: 'Comes with your first crossbow.', title: 'New: Three fronts',
        text: 'Enemies land at 3 piers. Each path has its own gate. The wave preview counts the enemies per front.',
        tipHead: 'How to:', tip: 'A tower between two fronts hits both. The south front needs a depot first. For the third star no gate may lose more than 2 ♥.',
      }, {
        locked: 'Comes after wave 3.', title: 'Enemy supply',
        text: 'The enemy has supplies too. A slow supply wagon rides with some waves. It costs no ♥. If it gets through, the next wave has +10 % HP. If it falls, you get gold and 15 bolts in the HQ, and the next wave has −10 %.',
        tipHead: 'How to:', tip: 'Set towers near the path end to “Strongest”. They shoot at the wagon then, but less at the runners.',
      }, {
        locked: 'Comes after wave 2.', title: 'New: Acid at the harbour canal',
        text: 'Chain E is open. The saltworks stands only by the water: at the harbour canal below left of the HQ or at the harbour. The acid works turns salt into acid.',
        tipHead: 'How to:', tip: 'The acid sprayer corrodes a whole group. Acid corrodes: an etched enemy has 3 less armour and takes 40 % more damage from every tower. Place it between the two paths of one front, then it hits both.',
      }, {
        locked: 'Comes after wave 15.', title: 'Trial: Storm on one gate',
        text: 'From now on, in some waves a big group storms one gate only. The wave preview counts the enemies per front, for example “2 | 2 | 32”.',
        tipHead: 'How to:', tip: 'Look at the numbers per front before every wave. Spend your free gold at the gate the storm hits: mortars or crossbows.',
      }],
    },
  },
};

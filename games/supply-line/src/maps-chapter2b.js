// Chapter II, maps 8–10 (SL-055 … SL-057, CODEX SLC-032 … SLC-034; FEEDBACK 2026-12-04 01:30: Claude builds 8–10,
// Codex 6–7 in maps-chapter2.js). Same shape as CONFIG.maps entries; English texts in CHAPTER_2B_EN.

export const CHAPTER_2B = {
  // Map 8: the new idea is finite resource fields (src/sim/reserves.js). Every field holds deplete[kind] units
  // per tile. The small forests next to the HQ run dry around wave 5–7; the big fields lie far out, behind or
  // between the path lanes. The network has to wander, and worked-out extractors are torn down for a refund.
  ausgeschoepft: {
    name: 'Ausgeschöpft',
    blurb: 'Ein altes Bergbautal. Jedes Feld gibt nur eine bestimmte Menge her. Die großen Vorkommen liegen weit draußen.',
    idea: 'Neu: Versiegende Vorkommen',
    biome: 'mountain',
    cols: 40,
    rows: 26,
    path: [[40, 4], [17, 4], [17, 11], [30, 11], [30, 15], [5, 15], [5, 21], [40, 21]],
    hq: { col: 12, row: 7 },
    camera: { col: 15, row: 9 },
    // Units per tile of a field (reserves.js). A 2×2 forest holds 4 × deplete.forest wood.
    deplete: { forest: 40, ore: 45, coal: 45, oil: 60, copper: 45 },
    // SL-053 probe: towers earn veteran ranks by kills (sim/veterans.js). Towers stay while the network wanders.
    veterans: true,
    // SL-053 probe Verbund: touching towers of the same kind fire faster and share one magazine (sim/bonds.js, ART.md D5).
    bonds: true,
    resources: {
      // Near the HQ: small forests (run dry first). Far out: big forests west, inside the loop and east.
      forest: [[10, 10, 2, 2], [14, 7, 2, 1], [5, 2, 3, 3], [20, 12, 3, 3], [33, 6, 4, 4], [8, 17, 5, 2], [1, 9, 3, 4]],
      ore: [[22, 6, 2, 2], [35, 13, 2, 3]],
      coal: [[24, 12, 2, 2], [1, 17, 2, 3]],
      // Chains C and D only outside the campaign (classic and endless use all chains).
      oil: [[36, 23, 2, 2]],
      copper: [[14, 23, 3, 2]],
    },
    where: {
      forest: 'neben dem HQ',
      chainB: 'Erz liegt oben in der Pfadschleife, Kohle unten darin. Größere Vorkommen liegen weit rechts und links unten.',
      chainC: 'Die Ölquelle liegt rechts unten hinter dem letzten Pfad.',
      chainD: 'Kupfer liegt unten in der Mitte hinter dem letzten Pfad. Die Wickelei braucht auch Kohle.',
    },
    wonTip: 'Das Tal ist ausgeschöpft, aber es hält. Dein Netz ist mit dem Nachschub gewandert.',
    campaign: {
      hp: 1.0,
      startTech: ['chainB'],
      waves: [
        // SL-052 probe „Störsender“ from wave 10: carriers near it stand still (sim/jammer.js).
        // The network wanders to far fields here, and its long ways cross the path lanes.
        1, 2, 3, 4, { wave: 5, add: [['beetle', 2, 2.4, 10]] }, 6, 7, { wave: 8, add: [['shield', 3, 1.6, 8]] },
        9, { wave: 10, add: [['jammer', 3, 2.2, 4]] }, 11, { wave: 12, add: [['jammer', 4, 2, 6]] }, 13,
        { wave: 14, add: [['jammer', 5, 1.8, 4]] },
        { wave: 15, add: [['colossus', 2, 14, 24]] },
      ],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve'],
      // Third star: at most 4 sawmills at any time – tear down a worked-out sawmill before you build the next.
      challenge: { kind: 'maxBuilt', type: 'sawmill', n: 4, plural: 'Sägewerke' },
      learn: [
        {
          id: 'reserves', opens: [], when: { built: 'sawmill' }, locked: 'Kommt mit deinem ersten Sägewerk.',
          title: 'Neu: Versiegende Vorkommen', icon: 'sawmill',
          text: 'Jedes Feld hat einen Vorrat. Die Zahl auf dem Feld zeigt, wie viel es noch hergibt. Bei 0 steht das Werk still.',
          tipHead: 'So geht’s:',
          tip: 'Baue rechtzeitig Depots zu den großen Feldern. Reiß leere Werke ab, dann bekommst du Gold zurück.',
        },
        {
          // SL-053 probe: Verbund.
          id: 'bonds', opens: [], when: { after: 1 }, locked: 'Kommt nach Welle 1.',
          title: 'Neu: Verbund', icon: 'crossbow',
          text: 'Zwei gleiche Türme nebeneinander bilden einen Verbund, auch schräg. Jeder Nachbar gibt +8 % Feuerrate, höchstens 4 zählen. Der Verbund teilt ein Magazin: Ein Träger bringt bis zu 3 Munition auf einmal.',
          tipHead: 'So geht’s:',
          tip: 'Ein Verbund spart Fahrten durch volle Depots. Aber er hängt an einem Weg: Ist der Weg gekappt oder der Wald leer, stehen alle seine Türme zugleich leer.',
        },
        {
          // SL-053 probe: veteran ranks.
          id: 'veterans', opens: [], when: { after: 3 }, locked: 'Kommt nach Welle 3.',
          title: 'Neu: Veteranen', icon: 'crossbow',
          text: 'Türme sammeln Erfahrung. Nach 12, 30 und 60 besiegten Gegnern steigt ein Turm auf Rang I, II und III. Je Rang macht er 10 % mehr Schaden. Die Winkel am Sockel zeigen den Rang.',
          tipHead: 'So geht’s:',
          tip: 'Halte deine Veteranen versorgt. Reißt du einen Turm ab, ist sein Rang verloren. Verlege lieber die Werke als die Türme.',
        },
        {
          // SL-052 probe: the net enemy of this map.
          id: 'jammer', opens: [], when: { after: 9 }, locked: 'Kommt nach Welle 9.',
          title: 'Neu: Störsender', icon: 'jammer',
          text: 'Der Störsender läuft den Pfad entlang und macht ein Funkloch. Im violetten Kreis um ihn (3 Felder) stehen deine Träger still.',
          tipHead: 'So geht’s:',
          tip: 'Vor der Welle zeigt die Karte die Wege im Funkloch violett. Führe sie abseits vom Pfad, oder fülle die Magazine vorher: Ein voller Turm hält das Funkloch aus.',
        },
      ],
    },
  },

  // Map 9: the new idea is a second, small HQ (Vorposten, CONFIG.buildings.hq.outpost) in the east, between the two
  // middle lanes. The path passes the Vorposten first and the HQ last. Wood lies at both, ore only in the west, coal
  // only at the Vorposten: two chain-A networks run on their own, grenades need ore and coal in one network – 5 depots.
  vorposten: {
    name: 'Vorposten',
    blurb: 'Dein HQ steht im Westen, ein kleiner Vorposten im Osten. Versorge zwei Netze getrennt oder verbinde sie teuer.',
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
      oil: [[1, 22, 2, 2]],
      copper: [[37, 1, 2, 2]],
    },
    where: {
      forest: 'neben dem HQ und neben dem Vorposten',
      chainB: 'Erz liegt beim HQ im Westen, Kohle beim Vorposten. Für Granaten brauchst du beides in einem Netz.',
      chainC: 'Die Ölquelle liegt links unten hinter dem Ausgang.',
      chainD: 'Kupfer liegt oben rechts am Eingang.',
    },
    wonTip: 'Beide Lager halten. Dein Nachschub reicht von einem Ende der Karte zum anderen.',
    campaign: {
      hp: 1.0,
      startTech: ['chainB'],
      // SL-052 probe: saboteurs from wave 7. They stop where a depot link crosses the path (cols 11 and 20 between
      // HQ and Vorposten) and cut it for a while. A linked network pays with guarded crossings.
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 4, 1.2, 8]] }, 5, { wave: 6, add: [['beetle', 2, 2.4, 8]] },
        { wave: 7, add: [['saboteur', 3, 2.5, 4]] },
        // SL-052 probe „Sappeur“ from wave 10: it drills into the first depot near the path (sim/sapper.js).
        { wave: 8, add: [['shield', 4, 1.6, 8]] }, { wave: 9, add: [['saboteur', 4, 2.2, 2]] }, { wave: 10, add: [['sapper', 2, 3, 6]] },
        { wave: 11, add: [['saboteur', 5, 2, 6]] }, { wave: 12, add: [['sapper', 3, 2.6, 4]] }, { wave: 13, add: [['saboteur', 6, 1.8, 4]] },
        { wave: 14, add: [['sapper', 3, 2.4, 6]] },
        { wave: 15, add: [['colossus', 2, 12, 22], ['saboteur', 4, 2, 10]] },
      ],
      tech: ['doubleShift', 'depot2', 'ammoEff', 'reserve'],
      challenge: { kind: 'maxBuilt', type: 'depot', n: 4, plural: 'Depots' },
      learn: [
        {
          id: 'outpost', opens: [], when: { built: 'crossbow' }, locked: 'Kommt mit deiner ersten Armbrust.',
          title: 'Neu: Vorposten', icon: 'depot',
          text: 'Der Vorposten ist ein kleines zweites HQ mit eigenem Lager. Sein Netz ist klein, du kannst es ausbauen wie ein Depot.',
          tipHead: 'So geht’s:',
          tip: 'Die Gegner kommen zuerst am Vorposten vorbei. Baue dort Sägewerk, Werkstatt und Armbrüste. Verbinde beide Netze, wenn du Erz und Kohle zusammenbringen willst.',
        },
        {
          // SL-052 probe: the first net enemy.
          id: 'saboteur', opens: [], when: { after: 6 }, locked: 'Kommt nach Welle 6.',
          title: 'Neu: Saboteur', icon: 'saboteur',
          text: 'Der Saboteur greift dein Netz an. Er hält an der ersten Depot-Verbindung nahe am Pfad und kappt sie für 50 s. Ein violetter Ring zeigt vorher, welche. Stelle Türme an der Kreuzung auf Ziel „Netz“.',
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

    where: {
      forest: 'neben dem HQ',
      chainB: 'Erz liegt zwischen den Pfaden der Nordfront, Kohle zwischen den Pfaden der Südfront. Baue Depots nach Norden und nach Süden.',
      chainC: 'Die Ölquelle liegt rechts in der Mittelfront.',
      chainD: 'Kupfer liegt links am Hafen in der Mittelfront, Kohle im Süden.',
      chainE: 'Salz gibt es am Hafenkanal links unter dem HQ, Kohle im Süden.',
    },
    wonTip: 'Die Hafenfestung hält. Alle drei Fronten stehen – Kapitel II ist gewonnen.',
    campaign: {
      hp: 0.85,
      startTech: ['chainC', 'chainD', 'chainB', 'chainE'],
      // Boss waves 10, 13 and 15: the group index picks the front (waves.js routeOf, group g → front g mod 3),
      // so the Dampfkoloss of wave 10 takes the middle front past the HQ, the one of wave 13 the middle front too.
      // Probe „Feindlicher Tross“ (04.12.): a supply wagon in waves 4 (north), 8 (south) and two in 12 (north, middle).
      waves: [
        1, 2, 3, { wave: 4, add: [['flyer', 6, 1.2, 8], ['convoy', 1, 1, 0]] }, 5, { wave: 6, add: [['beetle', 3, 2.4, 8]] }, 7,
        { wave: 8, add: [['shield', 6, 1.6, 8], ['convoy', 1, 1, 0]] }, 9, { wave: 10, add: [['colossus', 1, 1, 20]] }, 11,
        { wave: 12, add: [['convoy', 2, 3, 0]] },
        { wave: 13, add: [['colossus', 1, 1, 24]] }, 14,
        { wave: 15, add: [['colossus', 2, 10, 20], ['leviathan', 1, 1, 34]] },
      ],
      // Probe „Forschung mit Weiche“ (04.12.): one of two nodes per branch (CONFIG.tech.nodes `pair`); Weiche II (05.12.):
      // a second switch per branch after either side of the first.
      tech: ['doubleShift', 'depot2', 'service', 'ammoEff', 'reserve', 'assembly', 'labWing', 'fastCarts', 'bigCarts', 'hardCore', 'farSight',
        'workshop', 'piecework', 'bigHall', 'farReach', 'spareAmmo', 'drillYard'],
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
          // Probe „Forschung mit Weiche“ (04.12.): the card comes with the first lab.
          id: 'switches', opens: [], when: { built: 'lab' }, locked: 'Kommt mit deinem ersten Labor.',
          title: 'Probe: Forschung mit Weiche', icon: 'lab',
          text: 'Jeder Ast der Forschung hat zwei Weichen: Du erforschst einen von zwei Knoten, der andere bleibt zu. Die zweite Weiche eines Asts öffnet nach der ersten. Die Karte zeigt vorher, was sich ändert.',
          tipHead: 'So geht’s:',
          tip: 'Jede Weiche kostet mehr: 100, 220, 340 … bis 700 FP. Ein Labor reicht für zwei bis drei. Ein zweites Labor bringt dich weiter, nimmt deinen Türmen aber Munition.',
        },
        {
          // Probe „Feindlicher Tross“ (04.12.): the card comes before the first wagon (wave 4).
          id: 'convoy', opens: [], when: { after: 3 }, locked: 'Kommt nach Welle 3.',
          title: 'Probe: Feindlicher Tross', icon: 'convoy',
          text: 'Auch der Gegner hat Nachschub. Ein langsamer Trosswagen fährt mit manchen Wellen. Er kostet kein ♥. Kommt er durch, hat die nächste Welle +10 % Lebenspunkte. Fällt er, bekommst du Gold und 15 Bolzen ins HQ, und die nächste Welle hat −10 %.',
          tipHead: 'So geht’s:',
          tip: 'Stelle Türme am Pfadende auf „Stärkster“. Dann schießen sie auf den Wagen, aber weniger auf die Läufer.',
        },
        {
          // Kette E im Finale (04.12.): salt only by the water (harbour canal or harbour), coal from the south front.
          id: 'acid', opens: ['saline', 'acidworks', 'acidSprayer'], when: { after: 2 }, locked: 'Kommt nach Welle 2.',
          title: 'Neu: Säure am Hafenkanal', icon: 'acidSprayer',
          text: 'Kette E ist frei. Die Saline steht nur am Wasser: am Hafenkanal links unter dem HQ oder am Hafen. Das Säurewerk macht aus Salz und Kohle Säure. Die Kohle liegt im Süden.',
          tipHead: 'So geht’s:',
          tip: 'Der Säurewerfer ätzt eine ganze Gruppe. Stelle ihn zwischen die zwei Pfade einer Front, dann trifft er beide. Gegen Panzer und Bosse hilft er wenig.',
        },
      ],
    },
  },
};

export const CHAPTER_2B_EN = {
  ausgeschoepft: {
    name: 'Worked Out',
    blurb: 'An old mining valley. Every field yields only so much. The big deposits lie far out.',
    idea: 'New: Fields run dry',
    where: {
      forest: 'next to the HQ',
      chainB: 'Ore lies at the top inside the path loop, coal at the bottom. Bigger deposits lie far right and bottom left.',
      chainC: 'The oil well lies bottom right beyond the last path.',
      chainD: 'Copper lies bottom centre beyond the last path. The coil works also needs coal.',
    },
    wonTip: 'The valley is worked out, but it holds. Your network moved with the supply.',
    campaign: {
      challenge: { plural: 'sawmills' },
      learn: [{
        locked: 'Comes with your first sawmill.', title: 'New: Fields run dry',
        text: 'Every field has a reserve. The number on the field shows how much it still yields. At 0 the works stop.',
        tipHead: 'How to:', tip: 'Build depots to the big fields in time. Tear down empty works to get gold back.',
      }, {
        locked: 'Comes after wave 1.', title: 'New: Bond',
        text: 'Two towers of the same kind side by side form a bond, also diagonally. Each neighbour adds +8 % fire rate, at most 4 count. The bond shares one magazine: a carrier brings up to 3 ammo at once.',
        tipHead: 'How to:', tip: 'A bond saves trips through busy depots. But it hangs on one way: if the way is cut or the forest runs dry, all its towers run empty at once.',
      }, {
        locked: 'Comes after wave 3.', title: 'New: Veterans',
        text: 'Towers gain experience. After 12, 30 and 60 defeated enemies a tower rises to rank I, II and III. Each rank adds 10 % damage. The chevrons on the base show the rank.',
        tipHead: 'How to:', tip: 'Keep your veterans supplied. Tear a tower down and its rank is lost. Move the works, not the towers.',
      }, {
        locked: 'Comes after wave 9.', title: 'New: Jammer',
        text: 'The jammer walks along the path and makes a radio hole. Inside the violet circle around it (3 tiles) your carriers stand still.',
        tipHead: 'How to:', tip: 'Before the wave the map shows the ways in the radio hole in violet. Run them away from the path, or fill the magazines first: a full tower outlasts the radio hole.',
      }],
    },
  },
  vorposten: {
    name: 'Outpost',
    blurb: 'Your HQ stands in the west, a small outpost in the east. Supply two networks on their own or link them at a cost.',
    idea: 'New: A second HQ',
    where: {
      forest: 'next to the HQ and next to the outpost',
      chainB: 'Ore lies at the HQ in the west, coal at the outpost. Shells need both in one network.',
      chainC: 'The oil well lies bottom left beyond the exit.',
      chainD: 'Copper lies top right at the entrance.',
    },
    wonTip: 'Both stores hold. Your supply reaches from one end of the map to the other.',
    campaign: {
      challenge: { plural: 'depots' },
      learn: [{
        locked: 'Comes with your first crossbow.', title: 'New: Outpost',
        text: 'The outpost is a small second HQ with its own store. Its network is small; you can upgrade it like a depot.',
        tipHead: 'How to:', tip: 'The enemies pass the outpost first. Build a sawmill, a workshop and crossbows there. Link both networks if you want to bring ore and coal together.',
      }, {
        locked: 'Comes after wave 6.', title: 'New: Saboteur',
        text: 'The saboteur attacks your network. It stops at the first depot link near the path and cuts it for 50 s. A violet ring shows which one first. Set towers at the crossing to target “Net”.',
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
        locked: 'Comes with your first lab.', title: 'Trial: Research with a switch',
        text: 'Each branch of research has two switches: you research one of two nodes, the other one stays closed. The second switch of a branch opens after the first. The card shows first what changes.',
        tipHead: 'How to:', tip: 'Each switch costs more: 100, 220, 340 … up to 700 RP. One lab is enough for two or three. A second lab gets you further, but it takes ammo from your towers.',
      }, {
        locked: 'Comes after wave 3.', title: 'Trial: Enemy supply',
        text: 'The enemy has supplies too. A slow supply wagon rides with some waves. It costs no ♥. If it gets through, the next wave has +10 % HP. If it falls, you get gold and 15 bolts in the HQ, and the next wave has −10 %.',
        tipHead: 'How to:', tip: 'Set towers near the path end to “Strongest”. They shoot at the wagon then, but less at the runners.',
      }, {
        locked: 'Comes after wave 2.', title: 'New: Acid at the harbour canal',
        text: 'Chain E is open. The saltworks stands only by the water: at the harbour canal below left of the HQ or at the harbour. The acid works turns salt and coal into acid. Coal lies in the south.',
        tipHead: 'How to:', tip: 'The acid sprayer corrodes a whole group. Place it between the two paths of one front, then it hits both. It does little against armour and bosses.',
      }],
    },
  },
};

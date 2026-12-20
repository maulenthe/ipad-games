// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'nightfall-keep',
  title: 'Nightfall Keep',
  version: '0.153.0',
};

// NK 3.0 ground rules shared by every map. Shapes on a map are [x, y, radius] in world units, keep at 0,0.
const GROUND = {
  footprint: 24, // a building's radius on the ground (collision)
  roadClearance: 36, // building centre to road centre line
  nearRadius: 70, // lumber camp / mason / mine reach to the forest, rock or ore edge
  openRadius: 60, // a farm needs this much open meadow around it
  hillRange: 45, // towers on a hill shoot further
  meadowFood: 1, // a farm on open meadow feeds one more troop
};

export const CONFIG = {
  placement: {
    castleMargin: 62, spacing: 58, wallSnap: 36,
    spurSteps: [0.9, 0.8, 0.7, 0.6, 0.5, 0.4], // QA 16.12.: hill sign = outermost free tower spot on the spur (share of its reach)
    refundFactor: 0.5, moveFactor: 0.25, refitFactor: 0.5, maxBuildings: 120,
    wallLine: { minLength: 30, maxLength: 360, lengthPerPalisade: 160, // a drawn wall costs one palisade per this length
      suggestHalf: 100, suggestSteps: [0, 60, -40, 120], // the lesson's ghost wall: half length, road shifts tried in order
      markOut: 170, markSeconds: 6, // lesson and warning mark the road this far beyond the wall, this long
      towerSide: 70, // before the wall opens, the warning offers a tower this far beside the road
      snap: 30, // a wall end this close to another wall's end joins it (rings close without a gap)
      // Drawing with the finger (Gesellschafter 20.12.): the end snaps to wall ends, gate posts and building edges within `snap`
      // (at least fingerSnap screen px), and to 0°/45°/90° from the last piece within `angle` degrees (pieces from angleFrom long).
      fingerSnap: 26, angle: 7, angleFrom: 40, edgeGap: 2, // a wall at a building ends this far outside buildingBlock
      maxCorners: 8, // corners in one drawn wall (a pause sets one; so does every maxLength)
      stepLength: 10, // the label counts the length in Schritt: world units per Schritt
      label: { up: 84, side: 120, top: 150 }, // screen px: the label stands this far above the finger, beside it near the top edge
      confirm: { below: 62, pad: 10 }, // screen px: ✓ and ✕ stand this far below the wall's end, this far inside the screen
      holdRing: { delay: 0.15, radius: 40 }, // long press on a wall: the ring shows after this many seconds, this wide (screen px)
      pieceReach: 22 }, // a long press this close to a wall line takes that piece (world units)
    frontDistance: 190, // road distance from the keep where the guide suggests the first defences
  },
  // A standing mage tower shows the weakest attacked road by day: the most enemy LP per point of damage per second.
  weakPoint: { seer: 'mage', roadReach: 600, keepGap: 60, samples: 24,
    // QA 13.12.: camp smoke by day – a vanguard weighs this much; the heaviest attack is the main force when the next is at most mainShare of it.
    vanguardThreat: 0.5, mainShare: 0.75 },
  synergies: {
    distance: 132,
    dotStep: 28, // build preview: green dots on this world grid where a pair bonus works
    bonuses: {
      house: { neighbor: 'farm', effect: 'income', amount: 3 },
      archer: { neighbor: 'palisade', effect: 'range', amount: 115 },
      palisade: { neighbor: 'barracks', effect: 'armor', amount: 0.2 },
      farm: { neighbor: 'barracks', effect: 'food', amount: 1 }, // the farm feeds the troops next door
      mine: { neighbor: 'house', effect: 'income', amount: 5 }, // miners live close by
      gate: { neighbor: 'barracks', effect: 'armor', amount: 0.2 },
    },
  },
  difficulty: {
    easy: { name: 'Leicht', enemies: 0.8, desc: 'Weniger gewöhnliche Gegner pro Nacht.' },
    normal: { name: 'Normal', enemies: 1, desc: 'Gegnerzahl wie bisher.' },
    hard: { name: 'Anspruchsvoll', enemies: 1.12, desc: 'Mehr gewöhnliche Gegner pro Nacht.' },
  },
  // Every map has its own grown terrain, roads and starting village. Roads run from outside to the keep.
  // `pressure` (Gesellschafter 20.12., "zu leicht"): ordinary enemies per group on this map, on top of the difficulty. Measured with the
  // bots (BALANCE.md): the good village wins, but the keep is hit and buildings fall; the same village without walls loses.
  campaigns: {
    short: { name: 'Kronland', pressure: 1.4, objective: 'Überstehe zwölf Nächte.', nights: 12,
      story: 'Ein kleines Dorf am Fluss braucht eine Burg. Hier lernst du Bauen, Mauern und den Kronrat.',
      // The learning map: each lesson opens new buildings on the day before its night (others are open from the start).
      lessons: [
        { night: 2, buildings: ['palisade'], text: 'Ziehe einen Mauerzug über eine Straße. Gegner müssen ihn brechen oder um ihn herumgehen.' },
        { night: 3, buildings: ['barracks', 'farm'], text: 'Die Kaserne stellt Truppen. Tippe auf sie und setze ihren Sammelpunkt an eine Straße. Ein Hof versorgt mehr Truppen.' },
        { night: 4, buildings: ['lumber', 'mason'], text: 'Der Ort zählt: Der Holzfäller steht am Waldrand und macht Mauern billiger. Der Steinmetz steht an den Felsen und baut die Burg aus.' },
        { night: 5, buildings: ['mage', 'fireTrap', 'gate'], text: 'Antworten auf besondere Gegner: Die Feuerfalle trifft Rudel, das Wachtor hält Oger auf, der Magierturm zeigt die schwächste Stelle.' },
      ],
      start: [{ type: 'house', x: -70, y: -110 }, { type: 'house', x: 62, y: -130 }],
      terrain: { ...GROUND, buildRadius: 350,
        roads: [
          { name: 'Nordweg', pts: [[150, -1150], [90, -700], [-30, -360], [0, 0]] },
          { name: 'Westweg', pts: [[-1200, 140], [-760, 100], [-380, -20], [0, 0]] },
          { name: 'Südfurt', pts: [[840, 900], [560, 620], [290, 330], [0, 0]] },
        ],
        river: { width: 50, bridgeWidth: 68, pts: [[-1300, 640], [-760, 520], [-300, 560], [120, 470], [440, 490], [900, 380], [1300, 400]] },
        hills: [[-200, -200, 95], [215, -120, 85], [-150, 230, 80], [120, 250, 60]],
        forests: [[320, -310, 85], [-430, -300, 110], [-360, 330, 90], [620, 120, 140], [-800, -200, 170], [300, 760, 150],
          [-150, -760, 150], [-760, 820, 170], [880, -520, 170]],
        rocks: [[180, -330, 38], [-270, 140, 38], [520, -250, 50]],
        mountains: [[-1000, -850, 240], [650, -1050, 230], [1100, -150, 200], [-1180, -380, 190]],
      } },
    graupass: { name: 'Graupass', pressure: 1.05, objective: 'Baue dein Dorf und halte zwölf Nächte. Am Ende kommt der Nachtkönig.', nights: 12, startingGoldBonus: 50,
      story: 'Zwischen zwei Bergen liegt ein Pass mit einem Bach. Wer ihn hält, schützt das Tal.',
      // The first day shows the wall line: a ghost wall across tonight's road waits for "Bestätigen".
      lessons: [{ night: 1, buildings: ['palisade'], title: 'Neu: Mauerzug',
        text: 'Heute Nacht kommen die Plünderer über eine Straße. Ein Mauerzug quer über die Straße hält sie auf: Sie müssen ihn brechen oder um ihn herumgehen.' }],
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 10, spacing: 0.9 }] },
        { dirs: 1, groups: [{ type: 'raider', count: 12, spacing: 0.8 }] },
        { dirs: 1, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 12, spacing: 0.75 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 12, spacing: 0.7 }, { type: 'shieldbearer', count: 2 }] },
        { dirs: 2, groups: [{ type: 'wolf', count: 6, spacing: 0.6 }, { type: 'raider', count: 14, spacing: 0.65 }, { type: 'ogre', count: 1 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      // Balance 10.12.: enemies also get +15 % HP per siege night, so nights 6–12 cost the walled village buildings.
      siege: { cycle: 2, ramp: 0.25, hp: 0.15, dirs: 2, joins: [{ night: 7, type: 'ram', count: 1, grow: 0.25 }, { night: 9, type: 'shaman', count: 1, grow: 0.25 }], bosses: { 12: 'king' } },
      terrain: { ...GROUND, buildRadius: 330,
        roads: [
          { name: 'Bachfurt', pts: [[780, 0], [520, 0], [0, 0]] },
          { name: 'Graupass', pts: [[-780, 0], [-520, 0], [0, 0]] },
        ],
        river: { width: 46, bridgeWidth: 64, pts: [[380, -980], [300, -520], [338, -190], [262, 110], [322, 440], [252, 980]] },
        hills: [[-150, -165, 100], [168, 212, 84], [-460, 330, 150], [560, -360, 150]],
        forests: [[-262, -305, 104], [-95, -392, 78], [36, 352, 82], [-640, -250, 180], [610, 330, 170],
          [-480, 600, 160], [140, -680, 150], [-180, 700, 140]],
        rocks: [[208, -262, 42], [-330, 172, 40], [-590, 115, 54], [470, -115, 46]],
        mountains: [[-760, -760, 260], [-300, -900, 240], [700, -820, 280], [-820, 760, 260], [760, 780, 280], [250, 950, 220]],
      } },
    citadel: {
      pressure: 1.8,
      name: 'Steinkrone', objective: 'Baue die Burg bis zum Ende der vierzehnten Nacht auf Stufe 3 aus.', nights: 14,
      targetLevel: 3, startingGoldBonus: 20,
      story: 'Im Herbst ziehen die Plünderer zur Schlucht. Auf dem Felsen soll eine Steinburg stehen.',
      start: [{ type: 'archer', x: 0, y: 235 }],
      terrain: { ...GROUND, look: 'autumn', buildRadius: 310,
        roads: [
          { name: 'Schluchtweg', pts: [[-900, 820], [-560, 560], [-250, 300], [0, 0]] },
          { name: 'Kronsteig', pts: [[950, 700], [600, 470], [280, 200], [0, 0]] },
        ],
        river: { width: 40, bridgeWidth: 60, pts: [[-640, -1300], [-600, -760], [-400, -330], [-520, 100], [-600, 500], [-760, 1300]] },
        hills: [[0, 235, 62], [-270, 60, 80], [300, -20, 85], [-120, -200, 90], [160, -230, 80]],
        forests: [[-640, -260, 130], [560, -520, 150], [130, 600, 130], [820, 180, 150], [-250, 760, 140], [-900, 300, 150]],
        rocks: [[-40, -335, 50], [395, -210, 55], [-335, -175, 45], [520, 150, 55]],
        ore: [[70, -325, 34]],
        mountains: [[-150, -860, 320], [450, -900, 300], [950, -450, 260], [-1050, -300, 230], [1050, 950, 220], [250, 1080, 220]],
      } },
    ford: { name: 'Weidenfurt', pressure: 1.15, objective: 'Halte die Furt vierzehn Nächte.', nights: 14, startingGoldBonus: 80, // Balance 15.12.: 40 lost every line on "Anspruchsvoll"
      story: 'Ein breiter Fluss teilt das Tal. Rammböcke kommen schon in der zweiten Nacht über die Furt.',
      start: [{ type: 'house', x: -100, y: -110 }, { type: 'house', x: -110, y: 120 }],
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 9, spacing: 0.9 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 8, spacing: 0.8 }, { type: 'ram', count: 1 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 10, spacing: 0.75 }, { type: 'ram', count: 1 }, { type: 'shieldbearer', count: 1 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 10, spacing: 0.7 }, { type: 'ram', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 12, spacing: 0.7 }, { type: 'ram', count: 2 }, { type: 'shieldbearer', count: 2 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 13, spacing: 0.65 }, { type: 'ram', count: 2 }, { type: 'ogre', count: 1 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      siege: { cycle: 3, ramp: 0.15, joins: [{ night: 8, type: 'bat', count: 3, grow: 0.5, spacing: 0.7 }, { night: 11, type: 'shaman', count: 1, grow: 0.25 }], bosses: { 14: 'king' } },
      terrain: { ...GROUND, look: 'ford', buildRadius: 360,
        roads: [
          { name: 'Weidenweg', pts: [[-1200, -80], [-760, -40], [-360, 30], [0, 0]] },
          { name: 'Furtweg', pts: [[1200, 120], [780, 90], [420, 40], [0, 0]] },
          { name: 'Uferpfad', pts: [[-260, 1180], [-200, 760], [-90, 380], [0, 0]] },
          { name: 'Nordsteig', opens: 9, pts: [[0, -1200], [91, -755], [90, -369], [0, 0]] },
        ],
        river: { width: 64, bridgeWidth: 84, pts: [[260, -1300], [200, -700], [150, -300], [170, 0], [130, 320], [220, 760], [160, 1300]] },
        hills: [[-180, -170, 90], [-210, 210, 80], [340, -160, 85], [310, 250, 70]],
        forests: [[-420, -330, 110], [-470, 340, 100], [480, -440, 130], [530, 400, 140], [-900, -500, 170], [-860, 620, 160],
          [900, -230, 160], [860, 720, 150], [-100, -820, 150]],
        rocks: [[-290, -150, 38], [390, 150, 45], [-40, -330, 40]],
        mountains: [[-1100, -1000, 260], [700, -1100, 260], [1150, -700, 220], [-1150, 1050, 240], [700, 1150, 240]],
      } },
    moor: { name: 'Nebelmoor', pressure: 1.0, objective: 'Halte fünfzehn Nächte im Moor.', nights: 15, startingGoldBonus: 80,
      story: 'Im Moor steigt jeden Abend Nebel. Fledermäuse fliegen über jede Mauer – hier zählen die Türme.',
      start: [{ type: 'house', x: -90, y: -100 }, { type: 'archer', x: 120, y: -130 }],
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 10, spacing: 0.9 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 7, spacing: 0.8 }, { type: 'bat', count: 3, spacing: 0.8 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 8, spacing: 0.75 }, { type: 'bat', count: 3, spacing: 0.7 }, { type: 'shieldbearer', count: 1 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 3, spacing: 0.6 }, { type: 'raider', count: 7, spacing: 0.7 }, { type: 'bat', count: 3, spacing: 0.7 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 9, spacing: 0.7 }, { type: 'bat', count: 4, spacing: 0.6 }, { type: 'shaman', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 8, spacing: 0.65 }, { type: 'bat', count: 5, spacing: 0.6 }, { type: 'shaman', count: 1 }, { type: 'ogre', count: 1 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      siege: { cycle: 3, ramp: 0.08, joins: [{ night: 11, type: 'ram', count: 1, grow: 0.25 }, { night: 13, type: 'shieldbearer', count: 2, grow: 0.25 }], bosses: { 15: 'hydra' } },
      terrain: { ...GROUND, look: 'moor', buildRadius: 340,
        roads: [
          { name: 'Bohlenweg', pts: [[-120, -1180], [-60, -700], [40, -340], [0, 0]] },
          { name: 'Moorsteg', pts: [[1200, -160], [760, -140], [380, -40], [0, 0]] },
          { name: 'Weidenpfad', pts: [[-900, 880], [-560, 580], [-260, 280], [0, 0]] },
          { name: 'Schilfweg', opens: 10, pts: [[771, 919], [489, 582], [244, 291], [0, 0]] },
        ],
        river: { width: 40, bridgeWidth: 60, pts: [[-1300, 300], [-800, 420], [-400, 250], [-50, 330], [300, 220], [700, 360], [1300, 260]] },
        hills: [[180, -180, 80], [-200, -160, 70]],
        forests: [[-380, -110, 80], [320, -300, 90], [-460, -420, 120], [520, 90, 90], [-120, 540, 110], [600, -600, 150],
          [-800, -200, 150], [900, 520, 160], [200, 700, 140]],
        rocks: [[-330, 100, 40], [250, 110, 40]],
        // NK-144 bog pools [x, y, r]: nobody builds or walks in them (groundAt → water). Two small ones in the village ground.
        pools: [[-200, 20, 32], [0, 180, 28], [-580, 80, 60], [-180, -460, 56], [180, -500, 58], [120, 440, 50], [580, -280, 58],
          [-340, 520, 44], [440, -160, 36], [-280, -300, 38], [460, 400, 36], [640, 220, 40], [-540, -200, 46], [220, -700, 64],
          [-800, 160, 64], [-380, 700, 60], [800, 120, 60], [-780, -540, 60], [800, -340, 60], [-280, -700, 60], [600, 500, 56],
          [-620, 480, 46], [440, 700, 46], [380, -480, 44]],
        mountains: [[-1100, -900, 250], [800, -1050, 260], [1150, 950, 240], [-1150, -250, 200]],
      } },
    frost: { name: 'Frostmark', pressure: 1.05, objective: 'Überstehe sechzehn Winternächte und den Nachtkönig.', nights: 16, startingGoldBonus: 60,
      story: 'Der Winter kommt früh. Wolfsrudel und Oger ziehen über den Schnee, in der letzten Nacht der Nachtkönig.',
      start: [{ type: 'house', x: -90, y: -100 }],
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 8, spacing: 0.9 }, { type: 'wolf', count: 2, spacing: 0.6 }] },
        { dirs: 2, groups: [{ type: 'wolf', count: 3, spacing: 0.6 }, { type: 'raider', count: 7, spacing: 0.8 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 8, spacing: 0.75 }, { type: 'wolf', count: 4, spacing: 0.6 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 8, spacing: 0.7 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 9, spacing: 0.7 }, { type: 'wolf', count: 4, spacing: 0.6 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 5, spacing: 0.6 }, { type: 'raider', count: 10, spacing: 0.65 }, { type: 'shieldbearer', count: 2 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 10, spacing: 0.65 }, { type: 'wolf', count: 5, spacing: 0.6 }, { type: 'ogre', count: 1 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      siege: { cycle: 3, ramp: 0.15, joins: [{ night: 10, type: 'ram', count: 1, grow: 0.25 }, { night: 12, type: 'shaman', count: 1, grow: 0.25 }], bosses: { 16: 'king' } },
      terrain: { ...GROUND, look: 'winter', buildRadius: 350,
        roads: [
          { name: 'Eisweg', pts: [[900, -900], [600, -560], [260, -220], [0, 0]] },
          { name: 'Schneefeld', pts: [[-1200, 60], [-760, 40], [-380, -10], [0, 0]] },
          { name: 'Wolfsklamm', pts: [[120, 1200], [80, 760], [-30, 380], [0, 0]] },
          // NK-150: from night 10 the ice carries – the enemy crosses the frozen brook where there is no bridge.
          { name: 'Eispfad', opens: 10, pts: [[-640, -1200], [-580, -760], [-420, -470], [-240, -360], [-40, -230], [0, 0]] },
        ],
        river: { width: 46, bridgeWidth: 64, pts: [[-1300, -700], [-700, -560], [-300, -430], [100, -420], [420, -330], [800, -60], [1300, 240]] },
        hills: [[-170, -170, 90], [200, 160, 85], [-220, 220, 80]],
        forests: [[-430, -250, 110], [380, -60, 80], [430, 330, 110], [-420, 420, 110], [-900, -250, 170], [-850, 620, 170],
          [700, 700, 170], [300, -750, 150], [-200, -800, 150]],
        rocks: [[260, -60, 40], [-300, 120, 42]],
        ore: [[80, -300, 32]],
        mountains: [[-1000, -1050, 260], [1150, -500, 220], [-1150, 1000, 240], [700, 1150, 240], [1150, 600, 200]],
      } },
    heath: { name: 'Rabenhöhe', pressure: 1.05, objective: 'Halte sechzehn Nächte auf der Heide.', nights: 16, startingGoldBonus: 60,
      story: 'Auf der Heide stehen viele Hügel. Schamanen heilen die Plünderer – ein Turm auf dem Hügel sieht sie zuerst.',
      start: [{ type: 'house', x: -140, y: 60 }, { type: 'archer', x: 150, y: -150 }], // NK-099: the house stands off the Hügelpfad
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 9, spacing: 0.85 }, { type: 'shaman', count: 1 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 8, spacing: 0.8 }, { type: 'shaman', count: 1 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 9, spacing: 0.75 }, { type: 'shieldbearer', count: 2 }, { type: 'shaman', count: 1 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 10, spacing: 0.7 }, { type: 'shaman', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 11, spacing: 0.7 }, { type: 'shieldbearer', count: 2 }, { type: 'shaman', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 12, spacing: 0.65 }, { type: 'bat', count: 4, spacing: 0.7 }, { type: 'shaman', count: 2 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 12, spacing: 0.65 }, { type: 'shieldbearer', count: 3 }, { type: 'shaman', count: 2 }, { type: 'ogre', count: 1 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      siege: { cycle: 3, ramp: 0.18, joins: [{ night: 9, type: 'ram', count: 1, grow: 0.25 }, { night: 12, type: 'ogre', count: 1, grow: 0.25 }], bosses: { 16: 'hydra' } },
      terrain: { ...GROUND, look: 'heath', buildRadius: 350,
        roads: [
          { name: 'Rabensteig', pts: [[-1000, -760], [-620, -480], [-280, -200], [0, 0]] },
          { name: 'Heideweg', pts: [[1200, 220], [780, 160], [390, 60], [0, 0]] },
          { name: 'Hügelpfad', pts: [[-300, 1200], [-220, 760], [-110, 380], [0, 0]] },
          { name: 'Krähenpass', opens: 10, pts: [[600, -1039], [380, -658], [190, -329], [0, 0]] },
        ],
        river: { width: 38, bridgeWidth: 58, pts: [[600, -1300], [520, -760], [560, -360], [470, 40], [600, 500], [520, 1300]] },
        // NK-101: the west hill keeps ~100 px off the Hügelpfad, so its tower stands behind the wall.
        hills: [[150, -150, 80], [-230, 130, 85], [200, 200, 75], [-170, -260, 70], [40, -300, 60], [-330, 30, 70]],
        forests: [[-420, -460, 100], [380, -400, 100], [-520, 360, 110], [320, 440, 90], [-900, 100, 170], [880, -600, 160],
          [900, 700, 160], [-200, -880, 150], [150, 820, 150]],
        rocks: [[260, -40, 40], [80, 330, 38], [-380, -120, 40]],
        mountains: [[-1150, -1050, 260], [300, -1150, 240], [1150, -200, 200], [-1150, 900, 240], [800, 1150, 240]],
      } },
    cliff: { name: 'Klippenwacht', pressure: 0.95, objective: 'Halte achtzehn Nächte auf der Klippe.', nights: 18, startingGoldBonus: 70,
      story: 'Das Dorf steht auf einer Klippe am Meer. Viel Fels, wenig Platz – und schon in der zweiten Nacht kommt ein Oger.',
      start: [{ type: 'house', x: -110, y: 100 }, { type: 'archer', x: -150, y: -120 }],
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 10, spacing: 0.85 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 8, spacing: 0.8 }, { type: 'ogre', count: 1 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 9, spacing: 0.75 }, { type: 'shieldbearer', count: 2 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 10, spacing: 0.7 }, { type: 'ram', count: 1 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 10, spacing: 0.7 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 11, spacing: 0.7 }, { type: 'shieldbearer', count: 3 }, { type: 'ram', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 12, spacing: 0.65 }, { type: 'bat', count: 3, spacing: 0.7 }, { type: 'ogre', count: 2 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 13, spacing: 0.65 }, { type: 'shieldbearer', count: 3 }, { type: 'ogre', count: 2 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      siege: { cycle: 3, ramp: 0.5, joins: [{ night: 10, type: 'shaman', count: 1, grow: 0.25 }, { night: 13, type: 'wolf', count: 4, grow: 0.5, spacing: 0.6 }], bosses: { 12: 'king', 18: 'hydra' } },
      terrain: { ...GROUND, look: 'coast', buildRadius: 320,
        roads: [
          { name: 'Klippenweg', pts: [[-200, -1200], [-140, -760], [-60, -380], [0, 0]] },
          { name: 'Heringspfad', pts: [[-1200, 120], [-760, 60], [-380, 20], [0, 0]] },
          // NK-142 (QA 14.12.): the Dünenweg climbs along the cliff top; the Klippenkopf hill above it is the coast's choice.
          { name: 'Dünenweg', pts: [[250, 1200], [260, 760], [190, 420], [0, 0]] },
        ],
        river: { sea: true, width: 760, bridgeWidth: 0, pts: [[790, -1400], [710, -600], [750, 0], [690, 600], [770, 1400]] },
        hills: [[-170, -130, 80], [170, -170, 75], [250, 120, 72]],
        forests: [[-480, -420, 120], [-500, 420, 120], [-900, -500, 170], [-900, 650, 170], [-560, -900, 150], [-500, 980, 150]],
        rocks: [[230, -40, 45], [120, -320, 45], [-300, -240, 40], [-60, 330, 45], [-330, 250, 40], [280, -330, 40]],
        view: { maxX: 420 }, // the day view frames the cliff and a strip of sea (villageBounds)
        mountains: [[-1150, -1100, 240], [-1200, 1100, 240]],
      } },
    deepwood: { name: 'Dornwald', pressure: 0.85, objective: 'Halte achtzehn Nächte im Wald.', nights: 18, startingGoldBonus: 80,
      story: 'Tief im Wald ist jede Wiese kostbar. Wolfsrudel kommen schnell zwischen den Bäumen, Fledermäuse von oben.',
      start: [{ type: 'house', x: -90, y: 110 }, { type: 'archer', x: 130, y: -120 }],
      waves: [
        { dirs: 1, groups: [{ type: 'wolf', count: 3, spacing: 0.6 }, { type: 'raider', count: 7, spacing: 0.85 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 7, spacing: 0.8 }, { type: 'wolf', count: 3, spacing: 0.6 }, { type: 'bat', count: 2, spacing: 0.8 }] },
        { dirs: 2, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 8, spacing: 0.75 }, { type: 'bat', count: 3, spacing: 0.7 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 9, spacing: 0.7 }, { type: 'shaman', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 10, spacing: 0.7 }, { type: 'bat', count: 4, spacing: 0.6 }, { type: 'shieldbearer', count: 2 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 5, spacing: 0.6 }, { type: 'raider', count: 10, spacing: 0.65 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 11, spacing: 0.65 }, { type: 'bat', count: 5, spacing: 0.6 }, { type: 'shaman', count: 2 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 6, spacing: 0.6 }, { type: 'raider', count: 12, spacing: 0.65 }, { type: 'bat', count: 4, spacing: 0.6 }, { type: 'ogre', count: 1 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      // Balance 14.12.: +5 % HP per siege night, so the second half still presses (0.1 breaks the map).
      siege: { cycle: 3, ramp: 0.25, hp: 0.05, joins: [{ night: 10, type: 'ram', count: 1, grow: 0.25 }, { night: 13, type: 'shieldbearer', count: 2, grow: 0.25 }], bosses: { 12: 'king', 18: 'hydra' } },
      terrain: { ...GROUND, look: 'deepwood', buildRadius: 340,
        roads: [
          { name: 'Dornpfad', pts: [[-1100, -700], [-700, -460], [-330, -180], [0, 0]] },
          { name: 'Köhlerweg', pts: [[1200, -100], [780, -60], [390, 20], [0, 0]] },
          { name: 'Wolfsgrund', pts: [[60, 1200], [40, 760], [-40, 380], [0, 0]] },
          { name: 'Hohlweg', opens: 11, pts: [[0, -1200], [0, -760], [0, -380], [0, 0]] },
        ],
        river: { width: 34, bridgeWidth: 54, pts: [[-1300, 520], [-800, 470], [-420, 300], [-120, 230], [260, 300], [700, 480], [1300, 420]] },
        hills: [[160, -170, 75], [-200, 90, 70]],
        forests: [[-300, -360, 110], [260, -340, 110], [380, 160, 100], [-370, 40, 80], [-260, 470, 120], [300, 560, 120],
          [-700, -100, 170], [700, -400, 170], [-800, -800, 170], [200, -800, 180], [800, 800, 170], [-700, 900, 170],
          [-1000, 300, 150], [1000, 200, 150]],
        rocks: [[100, 300, 35], [-160, -280, 35]],
        mountains: [[-1150, -1150, 220], [1150, -1000, 220], [1150, 1100, 220]],
      } },
    summit: { name: 'Nachtzinne', pressure: 1.2, objective: 'Halte zwanzig Nächte auf dem Berg. Am Ende kommt die Finsternis.', nights: 20, startingGoldBonus: 100,
      story: 'Das Ende des Wegs: die Burg auf dem Pass. Vier Straßen führen herauf. In der zwölften Nacht kommt die Schattenhydra, in der sechzehnten der Nachtkönig, in der letzten die Finsternis.',
      epilogue: 'Die Finsternis ist fort. Auf allen zehn Karten brennen wieder die Lichter im Dorf.',
      start: [{ type: 'house', x: -110, y: 110 }, { type: 'archer', x: 150, y: -140 }, { type: 'farm', x: 120, y: 160 }],
      waves: [
        { dirs: 1, groups: [{ type: 'raider', count: 10, spacing: 0.85 }, { type: 'shieldbearer', count: 1 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 8, spacing: 0.8 }, { type: 'wolf', count: 2, spacing: 0.6 }] },
        { dirs: 2, groups: [{ type: 'raider', count: 9, spacing: 0.75 }, { type: 'ram', count: 1 }, { type: 'shaman', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 10, spacing: 0.7 }, { type: 'bat', count: 3, spacing: 0.7 }, { type: 'shieldbearer', count: 2 }] },
        { dirs: 3, groups: [{ type: 'wolf', count: 4, spacing: 0.6 }, { type: 'raider', count: 10, spacing: 0.7 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 11, spacing: 0.7 }, { type: 'shaman', count: 1 }] },
        { dirs: 4, groups: [{ type: 'raider', count: 10, spacing: 0.7 }, { type: 'ram', count: 1 }, { type: 'bat', count: 3, spacing: 0.7 }] },
        { dirs: 4, groups: [{ type: 'raider', count: 11, spacing: 0.65 }, { type: 'shieldbearer', count: 2 }, { type: 'ogre', count: 1 }] },
        { dirs: 3, groups: [{ type: 'raider', count: 10, spacing: 0.65 }, { type: 'wolf', count: 3, spacing: 0.6 }] },
      ],
      // Second act: the siege grows night by night (waves.js siegeNight).
      siege: { cycle: 3, ramp: 0.45, dirs: 4, joins: [{ night: 11, type: 'wolf', count: 3, grow: 0.5, spacing: 0.6 }, { night: 14, type: 'shaman', count: 1, grow: 0.25 }], bosses: { 12: 'hydra', 16: 'king', 20: 'darkness' } },
      terrain: { ...GROUND, look: 'alpine', buildRadius: 380,
        roads: [
          { name: 'Nordgrat', pts: [[100, -1200], [60, -760], [-30, -380], [0, 0]] },
          { name: 'Ostpass', pts: [[1200, 60], [760, 20], [380, -30], [0, 0]] },
          { name: 'Südserpentine', pts: [[-100, 1200], [220, 1020], [-180, 860], [200, 700], [-120, 520], [80, 330], [0, 0]] },
          { name: 'Westschlucht', pts: [[-1200, -120], [-760, -60], [-380, 30], [0, 0]] },
        ],
        river: { width: 30, bridgeWidth: 50, pts: [[-1300, -900], [-800, -700], [-420, -420], [-200, -300], [80, -260], [500, -460], [1300, -760]] },
        hills: [[-190, -150, 85], [200, -170, 80], [210, 210, 85], [-200, 210, 80], [0, 400, 60]],
        forests: [[-480, 420, 110], [480, 420, 110], [-460, -560, 100], [480, -620, 110]],
        rocks: [[-330, -170, 45], [330, 150, 45], [-300, 330, 40], [420, -230, 40]],
        ore: [[-120, -420, 32]],
        mountains: [[-700, -1100, 300], [700, -1100, 300], [-1100, -600, 260], [1100, -600, 260], [-1100, 600, 260], [1100, 650, 260],
          [-650, 1100, 280], [650, 1100, 280], [-700, -330, 150], [760, -330, 170], [-720, 580, 170], [750, 610, 170]],
      } },
    endless: { name: 'Endlos', objective: 'Überstehe so viele Nächte wie möglich.', startingGoldBonus: 30,
      terrain: { ...GROUND, buildRadius: 400,
        roads: [
          { name: 'Nordpass', pts: [[-200, -1150], [-120, -700], [40, -350], [0, 0]] },
          { name: 'Ostweg', pts: [[1200, -200], [760, -120], [380, 40], [0, 0]] },
          { name: 'Südweg', pts: [[240, 1150], [150, 720], [-40, 360], [0, 0]] },
          { name: 'Westfurt', pts: [[-1200, 260], [-780, 180], [-400, -30], [0, 0]] },
        ],
        river: { width: 48, bridgeWidth: 66, pts: [[-900, -1300], [-760, -700], [-560, -300], [-600, 60], [-520, 420], [-700, 900], [-640, 1300]] },
        hills: [[-190, -210, 90], [230, -200, 90], [220, 230, 90], [-230, 200, 85]],
        forests: [[400, -400, 110], [-370, -400, 100], [410, 400, 110], [-320, 450, 100], [900, 300, 170], [300, -880, 160],
          [700, -700, 170], [-950, -300, 150], [-250, 900, 170], [750, 850, 180]],
        rocks: [[-130, -430, 42], [430, 170, 45], [-440, 150, 45], [120, 440, 45]],
        ore: [[120, -420, 32]],
        mountains: [[-1150, -1000, 260], [1000, -950, 280], [1050, 900, 260], [-1100, 950, 240]],
      } },
  },
  // The campaign path: the first two maps are open, every later map opens after the one before it is won.
  campaignOrder: ['short', 'graupass', 'citadel', 'ford', 'moor', 'frost', 'heath', 'cliff', 'deepwood', 'summit'],
  guide: [
    { event: 'house', building: 'house', selector: '.construction-open', text: 'Tippe auf „Bauen“ und wähle das Haus. Tippe dann auf die markierte Wiese und bestätige. Ein Haus bringt jeden Morgen Gold.' },
    { event: 'archer', building: 'archer', selector: '.construction-open', text: 'Der Pfeil zeigt die Angriffsrichtung. Baue einen Bogenturm an die markierte Stelle neben der Straße.' },
    { event: 'startNight', selector: '.main-action', text: 'Beginne die erste Nacht. Dein Bogenturm schießt selbst.' },
    { event: 'watchNight', text: 'Dein Bogenturm schießt automatisch. Schau zu oder überspringe die Nacht.' },
    { event: 'buyDecree', selector: '.council-open', text: 'Jede Nacht bringt einen Kronpunkt. Öffne den Kronrat und wähle einen Beschluss.' },
  ],
  render: { maxPixels: 2_000_000 },
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3],
  },
  camera: {
    // The finger may pull the view past its bounds: only `rubber` of the way, at most `give` screen px; let go and it comes back at `settle` per second.
    rubber: 0.2, give: 90, settle: 12,
    minZoom: 0.3,
    maxZoom: 2.5,
    villageShare: 0.9, // share of the build radius the day view frames
    fitMargin: 1.10, // the framed area plus this margin factor fits on screen
    hudTop: 108, // includes the campaign objective below the top bar
    hudBottom: 90, // clears the action bar
    sheetRight: 388, // the side panel covers this many screen pixels from the right edge (style.css .sheet)
    lessonView: { side: 120, top: 60, bottom: 120 }, // screen px kept free around a new road right of its lesson card (QA 14.12.)
    gapView: { side: 160, top: 70, bottom: 110 }, // screen px kept free around the gap of a ring wall (its label sits above the ring)

  },
  save: {
    autosaveSeconds: 15,
  },

  // --- Map --------------------------------------------------------------
  map: {
    half: 1250, // the world reaches this far from the keep in every direction
    // Fog instead of a map edge (Gesellschafter 20.12., fog.js): it begins `lead` before the nearest road start (never later than `depth`
    // before the edge), is complete `depth` further out, bends round the corners with radius `corner`; the camera centre stops `camera` before it begins
    // (so about a fifth of the screen is fog at the stop, never the whole view).
    fog: { depth: 300, lead: 60, corner: 420, camera: 100 },
    castle: { radius: 44 },
    entryDistance: 260, // road distance from the keep where the day preview marks the attack
    attackEntranceOffset: 30, // marker in front of the road entrance
    campBack: 48, // NK-115: the enemy camp stands this far down the road behind the marker; the night starts when the first enemy reaches it
    slotRadius: 26, // drawn radius
    arriveEpsilon: 0.5, // px: a raider this close to its stop point has arrived (float safety)
    tapRadius: 40, // touch tolerance, world units
    // NK-182: a forest is no circle – its edge runs in bays and tongues. Reach at angle a = r × (1 − depth × (1 − w) / 2),
    // w = Σ weight × sin(k × a + phase) (weights sum to 1, phases from the forest's position). Shrinks only: never more forest than the circle.
    forestLobes: { depth: 0.3, waves: [[2, 0.5], [3, 0.32], [5, 0.18]] },
    // NK-185: hills as ridges – the 2-wave stretches them long, the 1-wave gives one fuller shoulder, the 3-wave a saddle.
    // Aimed waves (third entry true) point the long, full end – the spur – at the nearest road.
    // grow: the spur reaches about the old circle, so the tower spot by the road stays (Balance 16.12., BALANCE.md).
    hillLobes: { depth: 0.3, grow: 1.05, waves: [[2, 0.6, true], [1, 0.25, true], [3, 0.15]] },
    // NK-187: rock fields with tongues and bays instead of discs (never past the old circle, so no spot is lost by them).
    rockLobes: { depth: 0.32, waves: [[2, 0.55], [3, 0.3], [5, 0.15]] },
    // NK-188: bog pools with coves and tongues, gold veins long like a seam in the rock (both never past the old circle).
    poolLobes: { depth: 0.36, waves: [[2, 0.4], [3, 0.4], [4, 0.2]] },
    oreLobes: { depth: 0.45, waves: [[2, 0.75], [3, 0.25]] },
    enemyCardSeconds: 4, // a tapped enemy's card stays this long (night)
  },

  // Ways around a wall: enemies on foot walk around a wall end if the extra way fits their patience (enemy `detour`).
  walls: {
    gap: 40, // enemies decide this far before a wall; the way around rejoins the road as far behind it
    cell: 16, // hidden search grid for the way around
    thickness: 12, // a wall blocks this far from its line
    postHalf: 34, // a single palisade reaches this far to each side of the road
    roadHalf: 14, // the road itself stays walkable (bridges, forest tracks)
    searchExtra: 320, // longest extra way anyone accepts; a longer way counts as none
    buildingBlock: 30, // nobody walks closer than this to a building's centre: a row of houses closes a gap
    // NK 3.0 point 4: walls, buildings and rough ground closing a ring around the keep make it a fortress.
    // The guards then shoot from every road wall of the ring (damage by the wall's stage: palisade, stone, Wehrmauer).
    fortress: { margin: 40, range: 150, interval: 1.2, damage: [5, 8, 12], projectileSpeed: 480,
      // The plan to close it (ring-plan.js): at most this many ring walls, each this long, bent out (or in) when a building is in the way.
      planSteps: 8, pieceLength: 300, minPiece: 20, step: 8, clear: 4, bends: [0, 40, -30, 80, 120],
      // No arc stands: a straight wall across the narrowest spot of the way out (each side at most bridgeReach to an obstacle).
      bridgeReach: 170, bridgeStep: 4, bridgeTangent: 2, bridgeTries: 16,
      // NK-157: two rings to choose: close round the keep (this far beyond its margin) or out round the farms (this far inside the village ground).
      reach: { near: 24, far: 30 } },
  },

  troops: {
    name: 'Truppen', hp: 130, damage: 13, interval: 1.0, speed: 70,
    reach: 22, // melee distance
    engageRadius: 120, // troops leave their post for enemies this close to it
    postBehindWall: 45, // troops stand this far behind the road slot, towards the castle
    rallyRange: 320, // a barracks may send its troops this far to a rally point
    rallySpread: 16, // troops stand in a ring of this radius around the rally point
    retreatBelow: 0.3, // wounded troops (share of LP) walk back to their barracks
    restHeal: 12, // LP per second a wounded troop regains at its standing barracks
    returnAbove: 0.7, // rested troops (share of LP) go back to their post
    capPerBarracks: 3,
    perMorning: 1, // new troops per barracks every morning
    onBuild: 3, // troops a new barracks brings
  },

  // --- Economy ----------------------------------------------------------
  economy: {
    startGold: 50,
    castleIncome: 26, // gold every morning (Gesellschafter 20.12. "zu viel Gold": 30 → 26)
    rebuildFactor: 0.5, // ruins cost this fraction of the build cost
  },

  council: {
    pointsPerNight: 1,
    pointsPerBoss: 3,
    branches: [
      { id: 'economy', name: 'Wirtschaft', nodes: ['tax', 'trade', 'builders', 'charter'] },
      { id: 'military', name: 'Militär', nodes: ['armory', 'guard', 'volleys', 'drill'] },
      { id: 'magic', name: 'Magie', nodes: ['blessing', 'spring', 'embers', 'reservoir'] },
    ],
    nodes: {
      tax: { name: 'Steuern', cost: 1, gold: 12, desc: 'Die Burg bringt am Morgen 12 Gold mehr.' },
      trade: { name: 'Handelsrouten', cost: 2, requires: 'tax', gold: 2, desc: 'Jedes Haus bringt am Morgen 2 Gold mehr.' },
      builders: { name: 'Bauhütte', cost: 3, requires: 'trade', rebuildFactor: 0.25,
        desc: 'Ruinen kosten nur ein Viertel. Am Morgen baut die Bauhütte sie von selbst wieder auf, solange das Gold reicht.' },
      charter: { name: 'Handelsrecht', cost: 8, requires: 'builders', gold: 3, desc: 'Jedes Haus bringt am Morgen weitere 3 Gold.' },
      armory: { name: 'Waffenkammer', cost: 1, factor: 0.7, damage: 4, desc: 'Der Ausbau auf Stufe 3 kostet bei allen Gebäuden 30 % weniger, und Burgpfeile treffen mit +4 Schaden.' },
      guard: { name: 'Kronwache', cost: 2, requires: 'armory', hp: 105, damage: 14, desc: 'Jede intakte Kaserne stellt eine starke Kronwache.' },
      volleys: { name: 'Salven', cost: 3, requires: 'guard', damage: 6, desc: 'Burgpfeile verursachen weitere 6 Schaden.' },
      drill: { name: 'Drill', cost: 8, requires: 'volleys', factor: 1.5, desc: 'Alle Truppen verursachen 50 % mehr Schaden.' },
      blessing: { name: 'Burgsegen', cost: 1, startMana: 30, manaCap: 40, regen: 1, manaCost: 30, heal: 80,
        desc: 'Mana lädt nachts. Der Segen heilt die Burg automatisch um 80 LP, wenn ihr mindestens 80 LP fehlen. Kostet 30 Mana.' },
      spring: { name: 'Manaquelle', cost: 2, requires: 'blessing', regen: 1, desc: 'Gewinne nachts zusätzlich 1 Mana pro Sekunde.' },
      embers: { name: 'Glut', cost: 3, requires: 'spring', cooldownFactor: 0.7, desc: 'Feuerfallen laden zwischen Auslösungen 30 % schneller.' },
      reservoir: { name: 'Manaspeicher', cost: 8, requires: 'embers', extraMana: 40, desc: 'Dein Mana-Limit steigt um 40.' },
    },
  },

  // --- Buildings ----------------------------------------------------------
  // slot: 'build' stands on free ground, 'wall' snaps onto a road.
  buildings: {
    house: {
      name: 'Haus', icon: '⌂', slot: 'build', cost: 15, hp: 60,
      income: 7,
      desc: 'Bringt jeden Morgen Gold.',
    },
    archer: {
      name: 'Bogenturm', icon: '➶', slot: 'build', cost: 25, hp: 90,
      range: 175, damage: 12, interval: 1.0, projectileSpeed: 520,
      desc: 'Schießt automatisch auf Gegner in Reichweite.',
    },
    mage: {
      name: 'Magierturm', icon: '✦', slot: 'build', cost: 32, hp: 80,
      range: 145, damage: 8, interval: 1.6, splash: 55,
      desc: 'Trifft alle Gegner im Umkreis. Verursacht bei Schildträgern 50 % mehr Schaden. Zeigt am Tag die schwächste Stelle.',
    },
    farm: {
      name: 'Hof', icon: '♧', slot: 'build', cost: 20, hp: 65, food: 1,
      desc: 'Versorgt zusätzliche Truppen in deinen Kasernen.',
    },
    barracks: {
      name: 'Kaserne', icon: '⚑', slot: 'build', cost: 30, hp: 120,
      desc: 'Bildet Truppen aus. Truppen verteidigen nachts die nächste Straße.',
    },
    palisade: {
      name: 'Palisade', icon: '▥', slot: 'wall', cost: 10, hp: 150,
      desc: 'Sperrt die Straße. Gegner gehen außen herum oder schlagen sie ein. Ziehe sie bis an Wald, Felsen, Bach oder Gebäude. Eine Mauer ohne Straße schließt als Ringmauer den Weg außen herum. Ist der Ring um die Burg geschlossen, schießen Wachen von jedem Tor.',
    },
    gate: {
      name: 'Wachtor', icon: '▣', slot: 'wall', cost: 18, hp: 110,
      guardRange: 90, guardDamage: 4,
      desc: 'Sperrt die Straße. Truppen am Wachtor treffen härter.',
    },
    fireTrap: {
      name: 'Feuerfalle', icon: '♨', slot: 'wall', cost: 10, hp: 50, blocksRoad: false,
      triggerRadius: 38, blastRadius: 75, damage: 40, charges: 2, cooldown: 18,
      desc: 'Bodengegner lösen die Falle aus. Sie trifft Gegner im Kreis. Die Straße bleibt offen.',
    },
    mine: {
      name: 'Mine', icon: '⛏', slot: 'build', cost: 30, hp: 80,
      income: 15,
      desc: 'Bringt jeden Morgen viel Gold.',
    },
    lumber: {
      name: 'Holzfäller', icon: '🪓', slot: 'build', cost: 20, hp: 60,
      wallCostFactor: 0.5,
      desc: 'Palisaden und Wachtore kosten nur noch die Hälfte.',
    },
    mason: {
      name: 'Steinmetz', icon: '⚒', slot: 'build', cost: 30, hp: 80,
      wallHpFactor: 1.5, castleHpFactor: 1.5,
      desc: 'Palisaden, Wachtore und Burg haben 50 % mehr LP. Der Bergfried wird zum Steinturm.',
    },
  },

  // Each path lists its level-2 and level-3 changes to the base building.
  upgrades: {
    house: {
      market: [
        { name: 'Markt', cost: 18, hp: 85, income: 15, desc: 'Bringt mehr Gold am Morgen.' },
        { cost: 28, hp: 110, income: 28 },
      ],
      guild: [
        { name: 'Gilde', cost: 20, hp: 85, income: 9, upgradeFactor: 0.85, desc: 'Senkt die Kosten aller Upgrades. Nur die stärkste Gilde zählt.' },
        { cost: 28, hp: 110, income: 12, upgradeFactor: 0.7 },
      ],
    },
    farm: {
      estate: [
        { name: 'Großhof', cost: 18, hp: 90, food: 2, desc: 'Versorgt mehr Truppen.' },
        { cost: 25, hp: 115, food: 4 },
      ],
      pantry: [
        { name: 'Vorratslager', cost: 22, hp: 90, heal: 3, desc: 'Heilt Truppen in der Nacht. Nur das stärkste Vorratslager zählt.' },
        { cost: 28, hp: 115, food: 2, heal: 6 },
      ],
    },
    archer: {
      longbow: [
        { name: 'Langbogen', cost: 22, hp: 115, range: 225, damage: 16, desc: 'Erreicht Gegner aus größerer Entfernung.' },
        { cost: 34, hp: 145, range: 270, damage: 23, interval: 0.85 },
      ],
      ballista: [
        { name: 'Ballista', cost: 24, hp: 115, damage: 18, pierce: 45, pierceTargets: 1, desc: 'Trifft weitere Gegner hinter dem Ziel auf derselben Straße.' },
        { cost: 36, hp: 145, damage: 26, pierce: 65, pierceTargets: 2 },
      ],
    },
    mage: {
      fire: [
        { name: 'Feuer', cost: 26, hp: 105, damage: 10, burn: 4, burnTime: 2, desc: 'Setzt getroffene Gegner in Brand.' },
        { cost: 36, hp: 135, damage: 14, splash: 70, burn: 6, burnTime: 3 },
      ],
      frost: [
        { name: 'Frost', cost: 24, hp: 105, damage: 10, slow: 0.35, slowTime: 2, desc: 'Verlangsamt getroffene Gegner.' },
        { cost: 34, hp: 135, damage: 14, splash: 75, slow: 0.5, slowTime: 3 },
      ],
    },
    palisade: {
      stone: [
        { name: 'Steinmauer', cost: 8, hp: 460, desc: 'Hält mehr Angriffe aus.' },
        { name: 'Wehrmauer', cost: 15, hp: 740, desc: 'Verstärkte Steinmauer mit Ecktürmen. Hält die meisten Angriffe aus.' },
      ],
      spikes: [
        { name: 'Stachelwall', cost: 12, hp: 220, thorns: 5, desc: 'Verletzt Gegner, wenn sie den Stachelwall angreifen.' },
        { cost: 20, hp: 310, thorns: 9 },
      ],
    },
    gate: {
      watch: [
        { name: 'Wachstube', cost: 14, hp: 175, guardDamage: 6, desc: 'Verstärkt die Treffer naher Truppen.' },
        { cost: 24, hp: 245, guardDamage: 8 },
      ],
      iron: [
        { name: 'Verstärktes Tor', cost: 14, hp: 235, desc: 'Hält mehr Angriffe aus.' },
        { cost: 24, hp: 350 },
      ],
    },
    fireTrap: {
      spread: [
        { name: 'Breite Glut', cost: 14, hp: 55, blastRadius: 96, desc: 'Die Glut trifft Gegner in einem größeren Kreis.' },
        { cost: 22, hp: 65, blastRadius: 116 },
      ],
      embers: [
        { name: 'Dauerfeuer', cost: 16, hp: 55, charges: 3, desc: 'Die Feuerfalle löst öfter pro Nacht aus.' },
        { cost: 24, hp: 65, charges: 4 },
      ],
    },
    barracks: {
      knights: [
        { name: 'Ritter', cost: 24, hp: 150, troopHp: 180, troopDamage: 15, troopCap: 4, desc: 'Rüstet Truppen zu Rittern mit viel mehr LP auf. Die Kaserne fasst mehr Truppen.' },
        { cost: 34, hp: 185, troopHp: 240, troopDamage: 18, troopCap: 5 },
      ],
      spears: [
        { name: 'Speerträger', cost: 24, hp: 150, troopDamage: 19, troopReach: 30, antiHeavy: 1.5, troopCap: 4, desc: 'Truppen treffen härter und aus größerer Entfernung, besonders Reiter und Bosse. Die Kaserne fasst mehr Truppen.' },
        { cost: 34, hp: 185, troopDamage: 25, troopReach: 36, antiHeavy: 2, troopCap: 5 },
      ],
    },
    mine: {
      deep: [
        { name: 'Tiefbau', cost: 24, hp: 105, income: 24, desc: 'Fördert mehr Gold.' },
        { cost: 36, hp: 135, income: 38 },
      ],
      fortified: [
        { name: 'Befestigte Mine', cost: 16, hp: 180, income: 18, desc: 'Schützt die Goldmine mit mehr LP.' },
        { cost: 24, hp: 300, income: 22 },
      ],
    },
    lumber: {
      sawmill: [
        { name: 'Sägewerk', cost: 16, hp: 85, wallCostFactor: 0.4, desc: 'Senkt die Baukosten für Palisaden weiter.' },
        { cost: 24, hp: 110, wallCostFactor: 0.3 },
      ],
      beams: [
        { name: 'Stützbalken', cost: 16, hp: 85, wallHpFactor: 1.2, desc: 'Verstärkt alle Palisaden, Steinmauern und Stachelwälle.' },
        { cost: 24, hp: 110, wallHpFactor: 1.4 },
      ],
    },
    mason: {
      walls: [
        { name: 'Mauerwerk', cost: 22, hp: 105, wallHpFactor: 1.8, desc: 'Verstärkt alle Palisaden, Steinmauern und Stachelwälle.' },
        { cost: 30, hp: 135, wallHpFactor: 2.2 },
      ],
      keep: [
        { name: 'Burgbau', cost: 45, hp: 105, castleHpFactor: 1.8, desc: 'Der Bergfried wächst: mehr Gold am Morgen, stärkere Burgpfeile, mehr LP und Baugebiet.' },
        { cost: 70, hp: 135, castleHpFactor: 2.2 },
      ],
    },
  },

  castle: {
    name: 'Burg', hp: 260,
    // NK-091: each keep stage (Holzturm → Festung) widens the village ground: build radius + this, room for a second wall ring.
    buildGrowth: [0, 40, 85, 140],
    // NK-126: each keep stage pays every morning and arms the keep: gold, arrow damage, arrow range (Holzturm → Festung).
    // NK-127: stage 1 pays back in about 8 nights, so the mason competes with a tower instead of being a must-buy.
    stageIncome: [0, 4, 12, 22], stageDamage: [0, 3, 7, 12], stageRange: [0, 15, 30, 50],
    goalNight: 3, // from this night the HUD names the next keep stage as the build goal (first nights teach walls)
    // The keep has a small archer post of its own.
    range: 160, damage: 8, interval: 1.0, projectileSpeed: 520,
  },

  // --- Enemies ------------------------------------------------------------
  enemies: {
    raider: {
      name: 'Plünderer', plural: 'Plünderer', desc: 'Greift Gebäude und die Burg an.', hp: 32, speed: 42, damage: 6, interval: 1.0,
      reach: 30, // attack distance to walls/castle edge
      aggroRadius: 42, // attacks buildings this close to the road
      laneSpread: 14, // random sideways offset on the road (looks like a crowd)
      detour: 140, // walks around a wall if the extra way is at most this long
    },
    shieldbearer: { name: 'Schildträger', plural: 'Schildträger', answer: { building: 'mage', why: 'trifft Schilde mit 50 % mehr Schaden' }, desc: 'Schilde dämpfen Pfeile um 65 %. Magiertürme verursachen 50 % mehr Schaden.',
      hp: 48, speed: 38, damage: 8, interval: 1.05, reach: 30, aggroRadius: 34, laneSpread: 13,
      arrowDamageFactor: 0.35, magicDamageFactor: 1.5, detour: 90 },
    wolf: { name: 'Wolf', plural: 'Wölfe', answer: { building: 'fireTrap', why: 'trifft das ganze Rudel auf einmal', also: 'Oder schließe den Ring: Ohne Weg außen herum müssen Wölfe die Mauer brechen.' }, desc: 'Läuft schnell und greift im Rudel an.', hp: 19, speed: 73,
      damage: 4, interval: 0.75, reach: 22, aggroRadius: 28, laneSpread: 18, detour: 280 },
    ram: { name: 'Rammbock', plural: 'Rammböcke', answer: { building: 'archer', why: 'trifft ihn, bevor er die Mauer erreicht' }, desc: 'Verursacht dreifachen Schaden an Mauern.', hp: 100, speed: 30,
      damage: 8, wallDamage: 3, interval: 1.25, reach: 30, aggroRadius: 0, laneSpread: 8 },
    bat: { name: 'Fledermausschwarm', plural: 'Fledermausschwärme', answer: { building: 'archer', why: 'trifft Flieger, Mauern halten sie nicht' }, desc: 'Fliegt über Mauern und Truppen.', hp: 23, speed: 65,
      damage: 4, interval: 0.85, reach: 27, aggroRadius: 0, laneSpread: 21, flying: true },
    shaman: { name: 'Schamane', plural: 'Schamanen', answer: { building: 'mage', why: 'trifft den Heiler und seine Gruppe zugleich' }, desc: 'Heilt verwundete Gegner in seiner Nähe.', hp: 52, speed: 40,
      damage: 5, interval: 1.1, reach: 28, aggroRadius: 20, laneSpread: 14, detour: 120,
      support: { radius: 105, amount: 10, interval: 2 } },
    ogre: { name: 'Oger', plural: 'Oger', answer: { building: 'gate', why: 'Truppen am Wachtor treffen ihn härter' }, desc: 'Hält viel aus und trifft schwer.', hp: 155, speed: 35,
      damage: 14, interval: 1.2, reach: 32, aggroRadius: 31, laneSpread: 10, mounted: true },
    king: { name: 'Nachtkönig', plural: 'Nachtkönige', desc: 'Endgegner (Endlos: Nacht 10, Frostmark). Er schlägt Mauern schnell ein.', boss: true,
      answer: { building: 'archer', why: 'trifft ihn, bevor er die Mauer einschlägt' },
      hp: 295, speed: 30, damage: 15, wallDamage: 2, interval: 1.2, reach: 35, aggroRadius: 35, laneSpread: 0 },
    hydra: { name: 'Schattenhydra', plural: 'Schattenhydren', desc: 'Endgegner (Endlos: Nacht 20, Nachtzinne). Sie heilt Gegner in ihrer Nähe.', boss: true,
      answer: { building: 'mage', why: 'trifft sie und die Geheilten zugleich' },
      hp: 415, speed: 33, damage: 20, interval: 1.15, reach: 34, aggroRadius: 33, laneSpread: 0,
      support: { radius: 125, amount: 18, interval: 2 } },
    darkness: { name: 'Die Finsternis', plural: 'Finsternisse', desc: 'Endgegner (Endlos: Nacht 30, Nachtzinne). Sie fliegt über Mauern und Truppen.', boss: true,
      answer: { building: 'archer', why: 'trifft Flieger, Mauern halten sie nicht' },
      hp: 540, speed: 41, damage: 23, interval: 1.1, reach: 37, aggroRadius: 19, laneSpread: 0, flying: true },
  },

  // --- Nights -------------------------------------------------------------
  // dirs: number of different roads attacked; groups are sent along every chosen road.
  nights: {
    victoryNight: 30,
    // Gesellschafter 20.12.: whoever reaches the keep hits it this much harder. A wall that holds the enemy in the towers' range now decides
    // the night; a village without walls pays for it (bot test "the wall mistake").
    keepDamage: 1.3,
    campaignAssaults: {
      short: { rounds: [1, 8, 8, 9, 10, 11, 13, 14, 17, 20, 21, 23], interval: 14,
        shieldFormation: { firstNight: 5, count: 3, spacing: 0.25 } },
      citadel: { rounds: [1, 8, 8, 9, 9, 10, 10, 10, 11, 11, 12, 12, 13, 14], interval: 16, intervals: { 6: 6.5 } },
    },
    shieldbearers: { firstNight: 4, lastNight: 8, count: 1 },
    starCastleShare: 0.5,
    skipSafetySeconds: 900,
    endless: { bossEvery: 5, bosses: ['king', 'hydra', 'darkness'], firstRampNight: 8, rampPerNight: 0.12, maxPressure: 20,
      reportNights: 6,
      // NK-092: more towers alone must not hold forever: from this night every enemy gets this much more HP per night.
      hpFromNight: 20, hpPerNight: 0.05 },
    approach: { steps: 4, maxEnemies: 2, preludeSteps: 10, // preludeSteps (NK-115): time lapse until the first enemy reaches its camp
      rise: 0.5, fall: 0.25 }, // seconds: the clock speeds up this slowly and slows down this fast (no jumps between speeds)
    fastTailAfter: 42,
    fastTailSteps: 2,
    spawnInterval: 1.4, // seconds between enemies of a group
    bossDelay: 4, // seconds after the escort starts
    groupGap: 6, // seconds between consecutive groups on the same road
    nextActNight: 9,
    newRoadShare: 0.7, // NK-095: on its first night a new road brings only this share of its groups (a vanguard, no boss)
    // QA 09.12.: a vanguard raids, it does not conquer. After it took this share of the keep's HP it flees for `vanguardFlee` seconds and is gone.
    vanguardRaid: 0.5,
    vanguardFlee: 1.6,
    vanguardDelay: 15, // seconds: the vanguard scouts first and comes after the main force has struck
    // QA 10.12.: a vanguard plunders. Its raiders leave the road for these buildings within `radius`, each takes one sack
    // (`gold`, at most what the building holds: its morning income, a farm `farmGold`) and runs. The loot comes off the next morning's gold.
    vanguardLoot: { types: ['house', 'farm', 'mine'], radius: 130, gold: 5, farmGold: 6, step: 20 },
    laterGroupGap: 8,
    waves: [
      { dirs: 1, groups: [{ type: 'raider', count: 4 }] },
      { dirs: 2, groups: [{ type: 'raider', count: 3 }] },
      { dirs: 2, groups: [{ type: 'raider', count: 4 }, { type: 'raider', count: 2 }] },
      { dirs: 3, groups: [{ type: 'raider', count: 4 }, { type: 'raider', count: 2 }] },
      { dirs: 3, groups: [{ type: 'raider', count: 4 }, { type: 'raider', count: 3 }] },
      { dirs: 3, groups: [{ type: 'raider', count: 5 }, { type: 'raider', count: 3 }] },
      { dirs: 3, groups: [{ type: 'raider', count: 5 }, { type: 'raider', count: 4 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 6 }, { type: 'raider', count: 4 }] },
      { dirs: 4, groups: [{ type: 'wolf', count: 5 }, { type: 'raider', count: 5 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 5 }, { type: 'ram', count: 1 }], boss: 'king' },
      { dirs: 4, groups: [{ type: 'raider', count: 5 }, { type: 'ram', count: 2 }] },
      { dirs: 4, groups: [{ type: 'wolf', count: 6 }, { type: 'raider', count: 5 }, { type: 'ram', count: 1 }] },
      { dirs: 4, groups: [{ type: 'bat', count: 4 }, { type: 'raider', count: 5 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 5 }, { type: 'ram', count: 2 }, { type: 'bat', count: 4 }] },
      { dirs: 4, groups: [{ type: 'wolf', count: 6 }, { type: 'raider', count: 5 }, { type: 'shaman', count: 1 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 5 }, { type: 'shaman', count: 1 }, { type: 'bat', count: 5 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 5 }, { type: 'ogre', count: 1 }, { type: 'wolf', count: 5 }] },
      { dirs: 4, groups: [{ type: 'wolf', count: 5 }, { type: 'ogre', count: 1 }, { type: 'shaman', count: 1 }, { type: 'raider', count: 4 }] },
      { dirs: 4, groups: [{ type: 'ram', count: 2 }, { type: 'raider', count: 5 }, { type: 'bat', count: 5 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 6 }, { type: 'shaman', count: 1 }, { type: 'ogre', count: 1 }], boss: 'hydra' },
      { dirs: 4, groups: [{ type: 'wolf', count: 6 }, { type: 'ram', count: 2 }, { type: 'raider', count: 5 }] },
      { dirs: 4, groups: [{ type: 'bat', count: 5 }, { type: 'raider', count: 6 }, { type: 'shaman', count: 1 }] },
      { dirs: 4, groups: [{ type: 'ogre', count: 2 }, { type: 'wolf', count: 6 }, { type: 'raider', count: 4 }] },
      { dirs: 4, groups: [{ type: 'ram', count: 2 }, { type: 'raider', count: 6 }, { type: 'shaman', count: 1 }, { type: 'bat', count: 5 }] },
      { dirs: 4, groups: [{ type: 'wolf', count: 7 }, { type: 'ogre', count: 2 }, { type: 'raider', count: 5 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 7 }, { type: 'shaman', count: 2 }, { type: 'bat', count: 6 }] },
      { dirs: 4, groups: [{ type: 'ogre', count: 2 }, { type: 'ram', count: 2 }, { type: 'wolf', count: 6 }, { type: 'raider', count: 5 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 7 }, { type: 'ram', count: 2 }, { type: 'shaman', count: 2 }, { type: 'bat', count: 6 }] },
      { dirs: 4, groups: [{ type: 'wolf', count: 7 }, { type: 'ogre', count: 2 }, { type: 'shaman', count: 2 }, { type: 'raider', count: 6 }] },
      { dirs: 4, groups: [{ type: 'raider', count: 7 }, { type: 'ram', count: 2 }, { type: 'shaman', count: 2 }, { type: 'bat', count: 6 }, { type: 'ogre', count: 2 }], boss: 'darkness' },
    ],
  },

  // Hard caps per entity type (STANDARDS §3); keep the iPad at 60 FPS.
  limits: {
    enemies: 250,
    projectiles: 300,
    fx: 120,
  },

  // QA 12.12.: enemies press the grass down where they walk; the trail shows for `days` mornings.
  trails: {
    cell: 20, // world units per grid cell
    dirs: 8, // blade directions over half a turn
    full: 6, // walkers for a fully trodden cell
    days: 2,
    showSeconds: 3, // a tap on the report's trail line shows the trail stronger this long
  },

  fx: {
    hitFlash: 0.15,
    explosion: 0.5,
    loot: 1.2, // seconds a "−5 Gold" rises from a plundered building
    death: 0.4,
  },
};

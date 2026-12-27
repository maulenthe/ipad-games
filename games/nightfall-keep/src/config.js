// All tunable numbers live here. Game logic must not contain magic numbers.

export const GAME = {
  slug: 'nightfall-keep',
  title: 'Nightfall Keep',
  version: '0.99.0',
};

// NK 3.0 ground rules shared by every map. Shapes on a map are [x, y, radius] in world units, keep at 0,0.
const GROUND = {
  footprint: 24, // a building's radius on the ground (collision)
  roadClearance: 36, // building centre to road centre line
  nearRadius: 70, // the settlers' lumber camp, mason and mine reach this far to the forest, rock or ore edge
  openRadius: 60, // the settlers' farm wants this much open meadow around it
  hillRange: 45, // towers on a hill shoot further
};

export const CONFIG = {
  placement: {
    castleMargin: 106, spacing: 60, towerSpacing: 88, wallSnap: 36, // walls stay this far off the keep's middle (castle radius + margin); buildings stay off `court`
    // v0.155: the keep's ground is as large as the Festung from the first day: an oval yard and the strip its high tower covers.
    court: { cy: -10, rx: 150, ry: 128, spire: { half: 52, top: -205 } },
    // Houses form lanes: `roadside` px from the middle of a road, one every `step` px, rows `deep` px apart; a spot at most `pull` px away wins.
    rows: { types: ['house', 'barracks'], reach: 100, roadside: 62, step: 66, deep: 62, pull: 42 },
    // Walls fall into place (wall-shape.js): ends within `join` become one corner, an end within `onto` of a wall ends on it, a tower
    // within `toTower` becomes the corner; `same` = one point; at water a wall ends `bank` px before it, its gate stands `gateBank` px off
    // (the wall moves at most `maxShift`); an open end reaches `into` px into forest or rocks; a wall within `double` of another is refused;
    // houses keep `houseGap` px off a wall; a tower within `toCorner` of a corner stands on it; beside a gate the wall is `gateRoom` long;
    // a loose piece shorter than `loose` protects nothing.
    wallShape: { join: 58, onto: 30, toTower: 46, same: 8, bank: 8, gateBank: 34, maxShift: 120, into: 14, double: 28, houseGap: 44,
      toCorner: 48, gateRoom: 54, loose: 70,
      maxPush: 76 }, // a house in the way of a new wall steps aside at most this far,
    refundFactor: 0.5, moveFactor: 0.25, refitFactor: 0.5, maxBuildings: 120,
    wallLine: { minLength: 30, maxLength: 360, lengthPerPalisade: 160, // a drawn wall costs one palisade per this length
      suggestHalf: 100, suggestSteps: [0, 40, -40, 80], // the lesson's ghost wall: half length, road shifts tried in order
      secureMore: [40, 80], // „sichern“ makes its wall this much longer at an end when attackers would walk around it
      closeBends: [0, 0.45, -0.45, 0.9, -0.9], closeInto: 10, // closing an open wall end: straight on first, then bent (radians); this far into the obstacle
      markOut: 170, markSeconds: 6, // lesson and warning mark the road this far beyond the wall, this long
      towerBehind: 45, towerSide: 70, // „sichern“ offers a tower this far behind the wall, this far beside the road …
      towerNear: 190, towerSearch: 180, // … after the wall ends within this distance of the road's front; a hill within this search radius comes next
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
    frontDistance: 245, // road distance from the keep where the guide suggests the first defences
    houseRow: 165, // „ausbauen“ offers a house this far out along a quiet road
  },
  // How much of an attacked road the towers cover (camp smoke, the morning's protection bar, the warning on the night button).
  threat: { roadReach: 600, keepGap: 60, samples: 24,
    // Protection of a side (0..1) = time the enemy stands in reach / time the defence needs to kill him. A wall holds him there longer;
    // the longer his rounds take to arrive (`spawnShare`), the more time there is. The keep's own arrows reach `keepCover` of a road.
    seconds: 9, wallSeconds: 20, spawnShare: 0.2, keepCover: 0.25, squads: [0.6, 0.3], splash: 1.6,
    safe: 0.9, towerCover: 0.42, maxTowers: 9, maxSteps: 24,
    // v0.157: at the keep every tower near it and all its arrows hit the boss; bots win the boss night from 0.5 of the plain estimate on
    // (39 of 41 games) and lose below it (3 of 64). The factor moves that edge to `safe`.
    bossStay: 1.7 }, // a side counts as secured from `safe`; a new tower reaches about `towerCover` of the road
  synergies: {
    distance: 132,
    dotStep: 28, // build preview: green dots on this world grid where a pair bonus works
    bonuses: {
      house: { neighbor: 'farm', effect: 'income', amount: 3 },
      archer: { neighbor: 'palisade', effect: 'range', amount: 35 },
      palisade: { neighbor: 'barracks', effect: 'armor', amount: 0.2 } },
  },
  difficulty: {
    easy: { enemies: 0.8 },
    normal: { enemies: 1 },
    hard: { enemies: 1.08 } },
  // Every map has its own grown terrain, roads and starting village. Roads run from outside to the keep.
  // `pressure` (Gesellschafter 20.12., "zu leicht"): ordinary enemies per group on this map, on top of the difficulty. Measured with the
  // bots (BALANCE.md): the good village wins, but the keep is hit and buildings fall; the same village without walls loses.
  campaigns: {
    short: { pressure: 0.7, nights: 12,
      start: [{ type: 'house', x: -90, y: -128 }, { type: 'house', x: 78, y: -136 }],
      foes: ['shieldbearer', 'wolf'], specials: ['wolf', 'shieldbearer', 'ram'], boss: 'king',
      terrain: { ...GROUND, buildRadius: 350,
        roads: [
          { pts: [[150, -1150], [90, -700], [-30, -360], [0, 0]] },
          { pts: [[-1200, 140], [-760, 100], [-380, -20], [0, 0]] },
          { pts: [[840, 900], [560, 620], [290, 330], [0, 0]] },
        ],
        river: { width: 50, bridgeWidth: 68, pts: [[-1300, 640], [-760, 520], [-300, 560], [120, 470], [440, 490], [900, 380], [1300, 400]] },
        hills: [[-200, -200, 95], [215, -120, 85], [-150, 230, 80], [120, 250, 60]],
        forests: [[320, -310, 85], [-430, -300, 110], [-360, 330, 90], [620, 120, 140], [-800, -200, 170], [300, 760, 150],
          [-150, -760, 150], [-760, 820, 170], [880, -520, 170]],
        rocks: [[180, -330, 38], [-270, 140, 38], [520, -250, 50]],
        mountains: [[-1000, -850, 240], [650, -1050, 230], [1100, -150, 200], [-1180, -380, 190]],
      } },
    graupass: { pressure: 1, nights: 12, startingGoldBonus: 50,
      foes: ['wolf', 'shieldbearer'], specials: ['wolf', 'ogre', 'ram'], boss: 'king',
      terrain: { ...GROUND, buildRadius: 330,
        roads: [
          { pts: [[780, 0], [520, 0], [0, 0]] },
          { pts: [[-780, 0], [-520, 0], [0, 0]] },
        ],
        river: { width: 46, bridgeWidth: 64, pts: [[380, -980], [300, -520], [338, -190], [262, 110], [322, 440], [252, 980]] },
        hills: [[-150, -165, 100], [168, 212, 84], [-460, 330, 150], [560, -360, 150]],
        forests: [[-262, -305, 104], [-95, -392, 78], [36, 352, 82], [-640, -250, 180], [610, 330, 170],
          [-480, 600, 160], [140, -680, 150], [-180, 700, 140]],
        rocks: [[208, -262, 42], [-330, 172, 40], [-590, 115, 54], [470, -115, 46]],
        mountains: [[-760, -760, 260], [-300, -900, 240], [700, -820, 280], [-820, 760, 260], [760, 780, 280], [250, 950, 220]],
      } },
    citadel: { pressure: 0.95, nights: 12, targetLevel: 3, startingGoldBonus: 20,
      start: [{ type: 'archer', x: 0, y: 235 }],
      foes: ['shieldbearer', 'ram'], specials: ['shieldbearer', 'ram', 'ogre'], boss: 'king',
      terrain: { ...GROUND, look: 'autumn', buildRadius: 310,
        roads: [
          { pts: [[-900, 820], [-560, 560], [-250, 300], [0, 0]] },
          { pts: [[950, 700], [600, 470], [280, 200], [0, 0]] },
        ],
        river: { width: 40, bridgeWidth: 60, pts: [[-640, -1300], [-600, -760], [-400, -330], [-520, 100], [-600, 500], [-760, 1300]] },
        hills: [[0, 235, 62], [-270, 60, 80], [300, -20, 85], [-120, -200, 90], [160, -230, 80]],
        forests: [[-640, -260, 130], [560, -520, 150], [130, 600, 130], [820, 180, 150], [-250, 760, 140], [-900, 300, 150]],
        rocks: [[-40, -335, 50], [395, -210, 55], [-335, -175, 45], [520, 150, 55]],
        ore: [[70, -325, 34]],
        mountains: [[-150, -860, 320], [450, -900, 300], [950, -450, 260], [-1050, -300, 230], [1050, 950, 220], [250, 1080, 220]],
      } },
    ford: { pressure: 1.32, nights: 12, startingGoldBonus: 80, // Balance 15.12.: 40 lost every line on "Anspruchsvoll"
      start: [{ type: 'house', x: -110, y: -116 }, { type: 'house', x: -128, y: 96 }],
      foes: ['ram', 'shieldbearer'], specials: ['ram', 'wolf', 'ogre'], boss: 'king',
      terrain: { ...GROUND, look: 'ford', buildRadius: 360,
        roads: [
          { pts: [[-1200, -80], [-760, -40], [-360, 30], [0, 0]] },
          { pts: [[1200, 120], [780, 90], [420, 40], [0, 0]] },
          { pts: [[-260, 1180], [-200, 760], [-90, 380], [0, 0]] },
          { opens: 9, pts: [[0, -1200], [91, -755], [90, -369], [0, 0]] },
        ],
        river: { width: 64, bridgeWidth: 84, pts: [[260, -1300], [200, -700], [150, -300], [170, 0], [130, 320], [220, 760], [160, 1300]] },
        hills: [[-180, -170, 90], [-210, 210, 80], [340, -160, 85], [310, 250, 70]],
        forests: [[-420, -330, 110], [-470, 340, 100], [480, -440, 130], [530, 400, 140], [-900, -500, 170], [-860, 620, 160],
          [900, -230, 160], [860, 720, 150], [-100, -820, 150]],
        rocks: [[-290, -150, 38], [390, 150, 45], [-40, -330, 40]],
        mountains: [[-1100, -1000, 260], [700, -1100, 260], [1150, -700, 220], [-1150, 1050, 240], [700, 1150, 240]],
      } },
    moor: { pressure: 1.3, nights: 12, startingGoldBonus: 80,
      start: [{ type: 'house', x: -110, y: -110 }, { type: 'archer', x: 120, y: -130 }],
      foes: ['bat', 'shaman'], specials: ['bat', 'shieldbearer', 'bat'], boss: 'hydra',
      terrain: { ...GROUND, look: 'moor', buildRadius: 340,
        roads: [
          { pts: [[-120, -1180], [-60, -700], [40, -340], [0, 0]] },
          { pts: [[1200, -160], [760, -140], [380, -40], [0, 0]] },
          { pts: [[-900, 880], [-560, 580], [-260, 280], [0, 0]] },
          { opens: 10, pts: [[771, 919], [489, 582], [244, 291], [0, 0]] },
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
    frost: { pressure: 1.06, nights: 12, startingGoldBonus: 60,
      start: [{ type: 'house', x: -104, y: -118 }],
      foes: ['wolf', 'ogre'], specials: ['wolf', 'ogre', 'wolf'], boss: 'king',
      terrain: { ...GROUND, look: 'winter', buildRadius: 350,
        roads: [
          { pts: [[900, -900], [600, -560], [260, -220], [0, 0]] },
          { pts: [[-1200, 60], [-760, 40], [-380, -10], [0, 0]] },
          { pts: [[120, 1200], [80, 760], [-30, 380], [0, 0]] },
          // NK-150: from night 10 the ice carries – the enemy crosses the frozen brook where there is no bridge.
          { opens: 10, pts: [[-640, -1200], [-580, -760], [-420, -470], [-240, -360], [-40, -230], [0, 0]] },
        ],
        river: { width: 46, bridgeWidth: 64, pts: [[-1300, -700], [-700, -560], [-300, -430], [100, -420], [420, -330], [800, -60], [1300, 240]] },
        hills: [[-170, -170, 90], [200, 160, 85], [-220, 220, 80]],
        forests: [[-430, -250, 110], [380, -60, 80], [430, 330, 110], [-420, 420, 110], [-900, -250, 170], [-850, 620, 170],
          [700, 700, 170], [300, -750, 150], [-200, -800, 150]],
        rocks: [[260, -60, 40], [-300, 120, 42]],
        ore: [[80, -300, 32]],
        mountains: [[-1000, -1050, 260], [1150, -500, 220], [-1150, 1000, 240], [700, 1150, 240], [1150, 600, 200]],
      } },
    heath: { pressure: 1.15, nights: 12, startingGoldBonus: 60,
      start: [{ type: 'house', x: -140, y: 60 }, { type: 'archer', x: 150, y: -150 }], // NK-099: the house stands off the Hügelpfad
      foes: ['shaman', 'shieldbearer'], specials: ['shaman', 'bat', 'ogre'], boss: 'hydra',
      terrain: { ...GROUND, look: 'heath', buildRadius: 350,
        roads: [
          { pts: [[-1000, -760], [-620, -480], [-280, -200], [0, 0]] },
          { pts: [[1200, 220], [780, 160], [390, 60], [0, 0]] },
          { pts: [[-300, 1200], [-220, 760], [-110, 380], [0, 0]] },
          { opens: 10, pts: [[600, -1039], [380, -658], [190, -329], [0, 0]] },
        ],
        river: { width: 38, bridgeWidth: 58, pts: [[600, -1300], [520, -760], [560, -360], [470, 40], [600, 500], [520, 1300]] },
        // NK-101: the west hill keeps ~100 px off the Hügelpfad, so its tower stands behind the wall.
        hills: [[150, -150, 80], [-230, 130, 85], [200, 200, 75], [-170, -260, 70], [40, -300, 60], [-330, 30, 70]],
        forests: [[-420, -460, 100], [380, -400, 100], [-520, 360, 110], [320, 440, 90], [-900, 100, 170], [880, -600, 160],
          [900, 700, 160], [-200, -880, 150], [150, 820, 150]],
        rocks: [[260, -40, 40], [80, 330, 38], [-380, -120, 40]],
        mountains: [[-1150, -1050, 260], [300, -1150, 240], [1150, -200, 200], [-1150, 900, 240], [800, 1150, 240]],
      } },
    cliff: { pressure: 1.22, nights: 12, startingGoldBonus: 70,
      start: [{ type: 'house', x: -128, y: 92 }, { type: 'archer', x: -150, y: -120 }],
      foes: ['ogre', 'shieldbearer'], specials: ['ogre', 'wolf', 'ram'], boss: 'hydra',
      terrain: { ...GROUND, look: 'coast', buildRadius: 320,
        roads: [
          { pts: [[-200, -1200], [-140, -760], [-60, -380], [0, 0]] },
          { pts: [[-1200, 120], [-760, 60], [-380, 20], [0, 0]] },
          // NK-142 (QA 14.12.): the Dünenweg climbs along the cliff top; the Klippenkopf hill above it is the coast's choice.
          { pts: [[250, 1200], [260, 760], [190, 420], [0, 0]] },
        ],
        river: { sea: true, width: 760, bridgeWidth: 0, pts: [[790, -1400], [710, -600], [750, 0], [690, 600], [770, 1400]] },
        hills: [[-170, -130, 80], [170, -170, 75], [250, 120, 72]],
        forests: [[-480, -420, 120], [-500, 420, 120], [-900, -500, 170], [-900, 650, 170], [-560, -900, 150], [-500, 980, 150]],
        rocks: [[230, -40, 45], [120, -320, 45], [-300, -240, 40], [-60, 330, 45], [-330, 250, 40], [280, -330, 40]],
        view: { maxX: 420 }, // the day view frames the cliff and a strip of sea (villageBounds)
        mountains: [[-1150, -1100, 240], [-1200, 1100, 240]],
      } },
    deepwood: { pressure: 1.44, nights: 12, startingGoldBonus: 80,
      start: [{ type: 'house', x: -110, y: 118 }, { type: 'archer', x: 130, y: -120 }],
      foes: ['wolf', 'bat'], specials: ['wolf', 'bat', 'shaman'], boss: 'hydra',
      terrain: { ...GROUND, look: 'deepwood', buildRadius: 340,
        roads: [
          { pts: [[-1100, -700], [-700, -460], [-330, -180], [0, 0]] },
          { pts: [[1200, -100], [780, -60], [390, 20], [0, 0]] },
          { pts: [[60, 1200], [40, 760], [-40, 380], [0, 0]] },
          { opens: 11, pts: [[0, -1200], [0, -760], [0, -380], [0, 0]] },
        ],
        river: { width: 34, bridgeWidth: 54, pts: [[-1300, 520], [-800, 470], [-420, 300], [-120, 230], [260, 300], [700, 480], [1300, 420]] },
        hills: [[160, -170, 75], [-200, 90, 70]],
        forests: [[-300, -360, 110], [260, -340, 110], [380, 160, 100], [-370, 40, 80], [-260, 470, 120], [300, 560, 120],
          [-700, -100, 170], [700, -400, 170], [-800, -800, 170], [200, -800, 180], [800, 800, 170], [-700, 900, 170],
          [-1000, 300, 150], [1000, 200, 150]],
        rocks: [[100, 300, 35], [-160, -280, 35]],
        mountains: [[-1150, -1150, 220], [1150, -1000, 220], [1150, 1100, 220]],
      } },
    summit: { pressure: 0.85, nights: 12, startingGoldBonus: 100,
      start: [{ type: 'house', x: -110, y: 110 }, { type: 'archer', x: 150, y: -140 }, { type: 'farm', x: 120, y: 160 }],
      foes: ['shaman', 'ogre'], specials: ['wolf', 'ram', 'ogre'], boss: 'darkness',
      terrain: { ...GROUND, look: 'alpine', buildRadius: 380,
        roads: [
          { pts: [[100, -1200], [60, -760], [-30, -380], [0, 0]] },
          { pts: [[1200, 60], [760, 20], [380, -30], [0, 0]] },
          { pts: [[-100, 1200], [220, 1020], [-180, 860], [200, 700], [-120, 520], [80, 330], [0, 0]] },
          { pts: [[-1200, -120], [-760, -60], [-380, 30], [0, 0]] },
        ],
        river: { width: 30, bridgeWidth: 50, pts: [[-1300, -900], [-800, -700], [-420, -420], [-200, -300], [80, -260], [500, -460], [1300, -760]] },
        hills: [[-190, -150, 85], [200, -170, 80], [210, 210, 85], [-200, 210, 80], [0, 400, 60]],
        forests: [[-480, 420, 110], [480, 420, 110], [-460, -560, 100], [480, -620, 110]],
        rocks: [[-330, -170, 45], [330, 150, 45], [-300, 330, 40], [420, -230, 40]],
        ore: [[-120, -420, 32]],
        mountains: [[-700, -1100, 300], [700, -1100, 300], [-1100, -600, 260], [1100, -600, 260], [-1100, 600, 260], [1100, 650, 260],
          [-650, 1100, 280], [650, 1100, 280], [-700, -330, 150], [760, -330, 170], [-720, 580, 170], [750, 610, 170]],
      } },
    endless: { pressure: 0.8, startingGoldBonus: 30,
      foes: ['wolf', 'shieldbearer', 'ram', 'shaman'], specials: ['wolf', 'ram', 'bat', 'ogre'], bosses: ['king', 'hydra', 'darkness'],
      terrain: { ...GROUND, buildRadius: 400,
        roads: [
          { pts: [[-200, -1150], [-120, -700], [40, -350], [0, 0]] },
          { pts: [[1200, -200], [760, -120], [380, 40], [0, 0]] },
          { pts: [[240, 1150], [150, 720], [-40, 360], [0, 0]] },
          { pts: [[-1200, 260], [-780, 180], [-400, -30], [0, 0]] },
        ],
        river: { width: 48, bridgeWidth: 66, pts: [[-900, -1300], [-760, -700], [-560, -300], [-600, 60], [-520, 420], [-700, 900], [-640, 1300]] },
        hills: [[-190, -210, 90], [230, -200, 90], [220, 230, 90], [-230, 200, 85]],
        forests: [[400, -400, 110], [-370, -400, 100], [410, 400, 110], [-320, 450, 100], [900, 300, 170], [300, -880, 160],
          [700, -700, 170], [-950, -300, 150], [-250, 900, 170], [750, 850, 180]],
        rocks: [[-130, -430, 42], [430, 170, 45], [-440, 150, 45], [120, 440, 45]],
        ore: [[120, -420, 32]],
        mountains: [[-1150, -1000, 260], [1000, -950, 280], [1050, 900, 260], [-1100, 950, 240]],
      } } },
  // The campaign path: the first two maps are open, every later map opens after the one before it is won.
  campaignOrder: ['short', 'graupass', 'citadel', 'ford', 'moor', 'frost', 'heath', 'cliff', 'deepwood', 'summit'],
  // The introduction (guide.js) runs on the first map. Its game is the easy one, and in its first `safeNights` the keep never falls
  // below `floor` of its life. After `nudgeSeconds` without the right move the step is shown again, larger; after `helpSeconds` more
  // the game lays the building or the wall itself and only ✓ is left. A tap within `tapReach` screen px of the marked site counts.
  guide: { map: 'short', difficulty: 'easy', seed: 1, safeNights: 2, floor: 0.3, nudgeSeconds: 8, helpSeconds: 8, tapReach: 80, keepMark: -34,
    tipSeconds: 7, // a first-time tip stays this long
    restMs: 450, restFrames: 12 }, // a button that buys rests this long after a tap (a double tap never buys twice); a night can be
  // skipped after this long and this many pictures
  render: { maxPixels: 2_000_000 },
  sim: {
    tickRate: 20, // simulation steps per second
    speeds: [0, 1, 2, 3] },
  camera: {
    // The finger may pull the view past its bounds: only `rubber` of the way, at most `give` screen px; let go and it comes back at `settle` per second.
    rubber: 0.2, give: 90, settle: 12,
    glide: 9, glideFrom: 24, // a move of the view by the game (more than glideFrom screen px in one frame) glides: this fast (1/s)
    minZoom: 0.3,
    maxZoom: 2.5,
    villageShare: 0.9, // share of the build radius the day view frames
    villagePad: { towerTop: 62, side: 34 }, // px kept in view above and beside every building and wall end
    fitMargin: 1.10, // the framed area plus this margin factor fits on screen
    hudTop: 108, // includes the campaign objective below the top bar
    hudBottom: 90, // clears the action bar
    sheetRight: 388, // the side panel covers this many screen pixels from the right edge (style.css .sheet)
    gapView: { side: 160, top: 70, bottom: 110 }, // screen px kept free around the gap of a ring wall (its label sits above the ring)

  },
  save: {
    autosaveSeconds: 15 },

  // --- Map --------------------------------------------------------------
  map: {
    half: 1250, // the world reaches this far from the keep in every direction
    // Fog instead of a map edge (Gesellschafter 20.12., fog.js): it begins `lead` before the nearest road start (never later than `depth`
    // before the edge), is complete `depth` further out, bends round the corners with radius `corner`; the camera centre stops `camera` before it begins
    // (so about a fifth of the screen is fog at the stop, never the whole view).
    fog: { depth: 300, lead: 60, corner: 420, camera: 100 },
    castle: { radius: 44 },
    // A tap on the keep counts on its whole picture, which grows with its stage: [half width, height from its foot] in world px
    // (the pictures: theme.js keep.size; a test keeps both together).
    keepTap: [[45, 165], [85, 160], [55, 205], [105, 222], [118, 232]], keepFoot: 40,
    entryDistance: 332, // road distance from the keep where the day preview marks the attack
    attackEntranceOffset: 30, // marker in front of the road entrance
    campBack: 48, // NK-115: the enemy camp stands this far down the road behind the marker; the night starts when the first enemy reaches it
    slotRadius: 26, // drawn radius
    arriveEpsilon: 0.5, // px: a raider this close to its stop point has arrived (float safety)
    tapRadius: 40, // touch tolerance, world units
    enemyFirst: 0.6, // at night an enemy within this share of the tap radius is meant, even at a wall
    tapTall: [26, 58], // a tap counts this far up from a building's foot: houses, towers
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
    fortress: { margin: 40, range: 150, interval: 1.2, damage: [5, 6, 8, 10, 12], projectileSpeed: 480,
      // The plan to close it (ring-plan.js): at most this many ring walls, each this long, bent out (or in) when a building is in the way.
      planSteps: 8, pieceLength: 300, minPiece: 20, step: 8, clear: 4, bends: [0, 40, -30, 80, 120],
      // No arc stands: a straight wall across the narrowest spot of the way out (each side at most bridgeReach to an obstacle).
      bridgeReach: 170, bridgeStep: 4, bridgeTangent: 2, bridgeTries: 16,
      // NK-157: two rings to choose: close round the keep (this far beyond its margin) or out round the farms (this far inside the village ground).
      reach: { near: 24, far: 30 } } },

  troops: {
    hp: 130, damage: 13, interval: 1.0, speed: 95,
    reach: 22, // melee distance
    engageRadius: 120, // troops leave their post for enemies this close to it
    maxSquads: 5, // one squad per barracks
    postBehindWall: 45, // a squad stands this far behind its wall, towards the keep
    spread: 16, // the soldiers of a squad stand this far apart along the wall
    threatReach: 190, // a wall section is threatened once an enemy is this close to it
    threatPull: 14, farTap: 0.05, // a tap: a threatened section is this much nearer; along a ring wall the nearer gate wins
    guardReach: 100, // a soldier this close to his post mans the wall (he steps out to fight)
    keepPost: 34, keepAlarm: 110, // squads sent to the keep stand this far outside it; enemies this close to the keep raise the alarm
    retreatBelow: 0.3, // wounded troops (share of LP) walk back to their barracks
    restHeal: 6, // LP per second a wounded troop regains at its standing barracks
    returnAbove: 0.7, // rested troops (share of LP) go back to their post
    capPerBarracks: 3,
    perMorning: 1, // new troops per barracks every morning
    onBuild: 3, // troops a new barracks brings
  },

  // --- Economy ----------------------------------------------------------
  economy: {
    // The morning card offers houses before the keep while the village has fewer than base + perNight × night (at most `most`):
    // a house earns its price in three mornings, a stage of the keep in seven or more.
    houseGoal: { base: 2, perNight: 1, most: 9 },
    startGold: 50,
    castleIncome: 26, // gold every morning (Gesellschafter 20.12. "zu viel Gold": 30 → 26)
    rebuildFactor: 0.5, // ruins cost this fraction of the build cost
  },

  // A campaign brings 11 points before its last night (one per night). A whole branch costs 1 + 2 + 3 + 5 = 11: whoever wants the last
  // decree of a branch for the Endgegner puts everything into that branch (v0.156: the last decrees cost 8 before and were out of reach).
  council: {
    pointsPerNight: 1,
    pointsPerBoss: 3,
    branches: [
      { id: 'economy', nodes: ['tax', 'trade', 'builders', 'charter'] },
      { id: 'military', nodes: ['armory', 'guard', 'volleys', 'drill'] },
      { id: 'magic', nodes: ['blessing', 'spring', 'embers', 'reservoir'] },
    ],
    nodes: {
      tax: { cost: 1, gold: 12 },
      trade: { cost: 2, requires: 'tax', gold: 2 },
      builders: { cost: 3, requires: 'trade', rebuildFactor: 0.25 },
      charter: { cost: 5, requires: 'builders', gold: 3 },
      armory: { cost: 1, factor: 0.7, damage: 4 },
      guard: { cost: 2, requires: 'armory', hp: 105, damage: 14 },
      volleys: { cost: 3, requires: 'guard', damage: 6 },
      drill: { cost: 5, requires: 'volleys', factor: 1.5 },
      blessing: { cost: 1, startMana: 30, manaCap: 40, regen: 1, manaCost: 30, heal: 80 },
      spring: { cost: 2, requires: 'blessing', regen: 1 },
      embers: { cost: 3, requires: 'spring', cooldownFactor: 0.7 },
      reservoir: { cost: 5, requires: 'embers', extraMana: 40 } },
  },

  // --- Buildings ----------------------------------------------------------
  // slot: 'build' stands on free ground, 'wall' snaps onto a road.
  buildings: {
    house: { icon: '⌂', slot: 'build', cost: 18, hp: 60, income: 7 },
    archer: { icon: '➶', slot: 'build', cost: 25, hp: 90, range: 175, damage: 12, interval: 1.0, projectileSpeed: 520 },
    mage: { icon: '✦', slot: 'build', cost: 32, hp: 80, range: 145, damage: 8, interval: 1.6, splash: 55 },
    barracks: { icon: '⚑', slot: 'build', cost: 30, hp: 120 },
    palisade: { icon: '▥', slot: 'wall', cost: 15, hp: 150 },
    // Settlers build these themselves when the keep grows (CONFIG.castle.stages); they cost nothing and grow with it.
    farm: { icon: '♧', slot: 'build', settler: true, cost: 0, hp: 65 },
    lumber: { icon: '♠', slot: 'build', settler: true, cost: 0, hp: 60 },
    mason: { icon: '⚒', slot: 'build', settler: true, cost: 0, hp: 80 },
    mine: { icon: '⛏', slot: 'build', settler: true, cost: 0, hp: 80 } },
  // The build bar, left to right. Locked ones show the keep stage that opens them.
  buildBar: ['house', 'archer', 'palisade', 'barracks', 'mage'],

  // Each path lists its level-2 and level-3 changes to the base building.
  upgrades: {
    house: {
      market: [
        { cost: 18, hp: 85, income: 15 },
        { cost: 28, hp: 110, income: 28 },
      ],
      guild: [
        { cost: 20, hp: 85, income: 9, upgradeFactor: 0.85 },
        { cost: 28, hp: 110, income: 12, upgradeFactor: 0.7 },
      ] },
    archer: {
      longbow: [
        { cost: 22, hp: 115, range: 225, damage: 16 },
        { cost: 34, hp: 145, range: 270, damage: 23, interval: 0.85 },
      ],
      ballista: [
        { cost: 24, hp: 115, damage: 18, pierce: 45, pierceTargets: 1 },
        { cost: 36, hp: 145, damage: 26, pierce: 65, pierceTargets: 2 },
      ] },
    mage: {
      fire: [
        { cost: 26, hp: 105, damage: 10, burn: 4, burnTime: 2 },
        { cost: 36, hp: 135, damage: 14, splash: 70, burn: 6, burnTime: 3 },
      ],
      frost: [
        { cost: 24, hp: 105, damage: 10, slow: 0.35, slowTime: 2 },
        { cost: 34, hp: 135, damage: 14, splash: 75, slow: 0.5, slowTime: 3 },
      ] },
    barracks: {
      knights: [
        { cost: 24, hp: 150, troopHp: 180, troopDamage: 15, troopCap: 4 },
        { cost: 34, hp: 185, troopHp: 240, troopDamage: 18, troopCap: 5 },
      ],
      spears: [
        { cost: 24, hp: 150, troopDamage: 19, troopReach: 30, antiHeavy: 1.5, troopCap: 4 },
        { cost: 34, hp: 185, troopDamage: 25, troopReach: 36, antiHeavy: 2, troopCap: 5 },
      ] },
  },
  // Settlers' buildings grow with the keep: only a new picture and more LP.
  settlers: { farm: ['estate', 90, 115], lumber: ['sawmill', 85, 110], mason: ['keep', 105, 135], mine: ['deep', 105, 135],
    roadGap: 100, near: 160, step: 14 }, // they keep this far off the roads, start this far from the keep and look in rings of this step

  castle: {
    hp: 260,
    // v0.154 "Vom Holzturm zur Festung": five stages. Each opens exactly one thing (`unlock`), brings settlers, pays more gold every
    // morning, and gives LP (factor), arrow damage, range and village ground (all as totals of the stage).
    stages: [
      { cost: 0, income: 0, hp: 1, damage: 0, range: 0, ground: 0 },
      { cost: 45, income: 6, hp: 1.3, damage: 2, range: 10, ground: 30, unlock: 'barracks', settlers: ['farm'] },
      { cost: 80, income: 14, hp: 1.6, damage: 5, range: 25, ground: 60, unlock: 'stone', settlers: ['lumber', 'farm'] },
      { cost: 125, income: 25, hp: 2, damage: 9, range: 40, ground: 100, unlock: 'mage', settlers: ['mason', 'mine'] },
      { cost: 185, income: 38, hp: 2.6, damage: 14, range: 55, ground: 140, unlock: 'master', settlers: ['farm'] },
    ],
    // v0.155 one family: every wall, gate and corner tower is made of what the keep is made of (building.level = stage + 1).
    walls: [{ hp: 150 }, { hp: 220 }, { hp: 460 }, { hp: 600 }, { hp: 740 }],
    // What a stage opens (its words: TEXT.unlocks). `building` = the picture shown with it.
    unlocks: {
      barracks: { building: 'barracks' },
      stone: { building: 'palisade' },
      mage: { building: 'mage' },
      master: { building: 'archer' },
    },
    // The keep has a small archer post of its own.
    range: 160, damage: 8, interval: 1.0, projectileSpeed: 520,
  },

  // --- Enemies ------------------------------------------------------------
  enemies: {
    raider: { weight: 1, hp: 32, speed: 42, damage: 6, interval: 1.0,
      reach: 30, // attack distance to walls/castle edge
      aggroRadius: 42, // attacks buildings this close to the road
      laneSpread: 14, // random sideways offset on the road (looks like a crowd)
      detour: 140, // walks around a wall if the extra way is at most this long
    },
    shieldbearer: { weight: 1.7, answer: 'mage', hp: 48, speed: 38, damage: 8, interval: 1.05, reach: 30, aggroRadius: 34, laneSpread: 13,
      arrowDamageFactor: 0.35, magicDamageFactor: 1.5, detour: 90 },
    wolf: { weight: 0.7, answer: 'palisade', hp: 19, speed: 73,
      damage: 4, interval: 0.75, reach: 22, aggroRadius: 28, laneSpread: 18, detour: 280 },
    ram: { weight: 3, answer: 'archer', hp: 100, speed: 30,
      damage: 8, wallDamage: 3, interval: 1.25, reach: 30, aggroRadius: 0, laneSpread: 8 },
    bat: { weight: 0.8, answer: 'archer', hp: 23, speed: 65,
      damage: 4, interval: 0.85, reach: 27, aggroRadius: 0, laneSpread: 21, flying: true },
    shaman: { weight: 2.2, answer: 'mage', hp: 52, speed: 40,
      damage: 5, interval: 1.1, reach: 28, aggroRadius: 20, laneSpread: 14, detour: 120,
      support: { radius: 105, amount: 10, interval: 2 } },
    ogre: { weight: 5, answer: 'barracks', hp: 155, speed: 35,
      damage: 14, interval: 1.2, reach: 32, aggroRadius: 31, laneSpread: 10, mounted: true },
    king: { boss: true, armor: 10,
      answer: 'archer',
      hp: 3600, speed: 30, damage: 15, wallDamage: 4, interval: 1.2, reach: 35, aggroRadius: 35, laneSpread: 0 },
    hydra: { boss: true, armor: 10,
      answer: 'mage',
      hp: 5000, speed: 33, damage: 20, interval: 1.15, reach: 34, aggroRadius: 33, laneSpread: 0,
      support: { radius: 125, amount: 18, interval: 2 } },
    darkness: { boss: true, armor: 10,
      answer: 'archer',
      hp: 4200, speed: 41, damage: 23, interval: 1.1, reach: 37, aggroRadius: 19, laneSpread: 0, flying: true } },

  // --- Nights -------------------------------------------------------------
  // dirs: number of different roads attacked; groups are sent along every chosen road.
  nights: {
    // One plan for every map (waves.js). An attack has a budget in raiders (`weight` of each enemy type); the map's `pressure`
    // and the difficulty scale it. From `escortsFrom` a share of it is one of the map's `foes`; every `specialEvery`th night
    // most of it is one of the map's `specials`; the last night brings the boss. From `twoSidesFrom` the enemy comes over two roads.
    base: 6, grow: 1.4, accel: 0.6, escortsFrom: 4, escortShare: 0.3, specialEvery: 3, specialShare: 0.65,
    returnFrom: 6, twoSidesFrom: 7, sideShare: [0.7, 0.45], // main force and second force, as shares of the budget
    spacing: 0.7, // seconds between two enemies of a group (heavy ones: × weight, at most `maxSpacing`)
    maxSpacing: 2.5, groupSpan: 20, // a group never takes longer than this many seconds to arrive
    roundEvery: 3, maxRounds: 4, roundGap: 12, // an attack comes in rounds: one more every third night, seconds of quiet between them
    hpFrom: 6, hpPerNight: 0.06, // enemy LP grow this much per night from here
    // Endlos: a boss every twelfth night; after the first one each night adds this many raiders and this much LP.
    endlessBossEvery: 12, endlessGrow: 5, endlessHp: 0.12, reportNights: 6,
    bossWarn: 8, // from this many mornings before the boss night (night 3 of 12) the morning card says what his armour takes
    bossSide: 4, // … and from this many it names his side, how well it would hold and the next step for it
    // Gesellschafter 20.12.: whoever reaches the keep hits it this much harder. A wall that holds the enemy in the towers' range now decides
    // the night; a village without walls pays for it (bot test "the wall mistake").
    keepDamage: 1.3,
    bossSweep: 46, bossTroopDamage: 1.5, // v0.155: an Endgegner hits every soldier this close to his target, this much harder
    starCastleShare: 0.5,
    forecastMs: 5, // most time per frame for running tonight ahead (the morning card's „was fällt wohl“)
    skipSafetySeconds: 900,
    approach: { preludeSteps: 10, // preludeSteps (NK-115): time lapse until the first enemy reaches its camp
      rise: 0.5, fall: 0.25 }, // seconds: the clock speeds up this slowly and slows down this fast (no jumps between speeds)
  },

  // Hard caps per entity type (STANDARDS §3); keep the iPad at 60 FPS.
  limits: {
    enemies: 250,
    projectiles: 300,
    fx: 120 },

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
    death: 0.4 },
};

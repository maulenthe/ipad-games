// English texts (CEO 2026-12-03, App Store: German and English). German stays the source.
// config: same paths as CONFIG in config.js – put over CONFIG once at start (lang/overlay.js).
// text: German source text → English, for texts in the code (i18n.js t()). {name} marks a value.
// Terms follow the column „English“ in GLOSSAR.md. Keep English texts short (layout at 1180 × 820).

export const EN = {
  config: {
    i18n: { label: 'Language' },
    settings: {
      title: 'Settings',
      on: 'On',
      off: 'Off',
      toggles: { tips: 'Tips', dev: 'Developer overlay' },
      tutorial: 'Restart tutorial',
      saveHead: 'Save',
      save: { export: 'Export', import: 'Import' },
      back: 'Back',
    },
    menu: {
      buttons: { cont: 'Continue', next: 'New game', last: 'View last match', campaign: 'Campaign', commander: 'Commander' },
      starsLine: '{got} of {max} stars',
      talentHint: 'Each star gives 1 talent point',
      talentFree: '{n} TP free',
      talentSpent: '{n} TP spent',
    },
    difficulty: {
      levels: {
        easy: { name: 'Easy', blurb: 'Enemies have 25 % fewer hit points. You start with 30 lives and 320 gold.' },
        normal: { name: 'Normal', blurb: 'The game as intended. You start with 20 lives and 260 gold.' },
        iron: {
          name: 'Iron',
          blurb: 'You start with 10 lives and 260 gold. Every breach hurts. In endless mode enemies have 15 % more hit points.',
          campaignBlurb: 'You start with 10 lives and 260 gold. Every breach hurts.',
        },
      },
    },
    maps: {
      kohlental: { name: 'Coal Vale', blurb: 'A long path, plenty of forest near the HQ. Good for your first match.' },
      messingkueste: { name: 'Brass Coast', blurb: 'Enemies land at 2 jetties. Their paths meet at the HQ. Coal is scarce.' },
      kupferschlucht: { name: 'Copper Gorge', blurb: 'The path winds around the HQ. Copper lies left, coal right. Flyers and shield bearers come early.' },
      rostfluss: { name: 'Rust River', blurb: 'A river splits the map. Carriers cross only on bridges. Ore and coal lie on the far bank, armored beetles come early.' },
      eisenkessel: { name: 'Iron Cauldron', blurb: 'The finale: 2 fronts, 2 gates, one HQ in the middle. Your network must grow north and south.' },
    },
  },
  text: {
    // Main menu
    'Halte den Nachschub am Laufen.': 'Keep the supply running.',
    'Neues Spiel starten?': 'Start a new game?',
    'Du startest {map} auf {diff}.': 'You start {map} on {diff}.',
    '⚠ Dein aktueller Spielstand geht verloren.': '⚠ Your current game will be lost.',
    'Abbrechen': 'Cancel',
    'Neues Spiel': 'New game',
    'Schwierigkeit': 'Difficulty',
    'Anleitung': 'How to play',
    'Einstellungen': 'Settings',
    'Version {v}': 'Version {v}',
    'Welle {n}/∞': 'Wave {n}/∞',
    'Welle {n}/{total}': 'Wave {n}/{total}',
    'vor Welle 1': 'before wave 1',
    'Endlos': 'Endless',
    'Sieg': 'Victory',
    'Niederlage': 'Defeat',
    '{gold} Gold': '{gold} gold',
    '{gold} Gold + {add} Startkapital': '{gold} gold + {add} starting funds',
    // Settings
    'Tutorial neu starten?': 'Restart the tutorial?',
    'Das Tutorial beginnt mit einer neuen Partie. Dein aktueller Spielstand geht verloren.': 'The tutorial starts a new match. Your current game will be lost.',
    'Neue Partie mit Tutorial': 'New match with tutorial',
  },
};

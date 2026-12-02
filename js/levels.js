(function (global) {
  'use strict';

  const LEVELS = [
    {
      id: 1,
      name: 'Shadow Awakening',
      difficulty: 'Very Easy',
      difficultyClass: 'diff-very-easy',
      shortDesc: 'Learn WASD / Arrow movement, observe your delayed shadow, and make your first market delivery.',
      objective: 'Pick up Sun Silk, let your Shadow step onto the Echo Pad to unlock the gate, and deliver to Merchant Mira.',
      briefingTips: [
        'Move with WASD or Arrow Keys. Your spectral Shadow copies every move 3 steps behind you.',
        'Pick up the golden Sun Silk stall, then walk straight down the glowing Echo Carpet toward the gate.',
        'When your Shadow steps onto the Echo Pad, the market gate unlocks so you can deliver to Merchant Mira.'
      ],
      shadowDelay: 3,
      energyLimit: null,
      timeLimit: null,
      lighting: {
        mode: 'static',
        initial: 'daylight',
        cycleSeconds: 0,
        zones: []
      },
      map: [
        '############',
        '#......#...#',
        '#......#...#',
        '#S.........#',
        '#......#...#',
        '#..C...#...#',
        '#......#...#',
        '############'
      ],
      stalls: [
        { x: 3, y: 1, item: 'sun_silk' }
      ],
      customers: [
        {
          id: 'c1',
          name: 'Mira',
          x: 9,
          y: 3,
          requires: { daylight: 'sun_silk', shadowlight: 'sun_silk' }
        }
      ],
      gates: [
        { id: 'echo_gate', x: 7, y: 3, color: '#a855f7', label: 'Echo Gate', type: 'echo' }
      ],
      switches: [
        { id: 'echo_1', x: 3, y: 3, kind: 'echo', targetGate: 'echo_gate', color: '#a855f7' },
        { id: 'echo_2', x: 4, y: 3, kind: 'echo', targetGate: 'echo_gate', color: '#a855f7' }
      ],
      blockers: [],
      stepHints: [
        { x: 5, y: 3 },
        { x: 6, y: 3 }
      ],
      starThresholds: {
        threeMaxMistakes: 0,
        threeMinEnergyLeft: 0,
        twoMaxMistakes: 1,
        maxOptimalMoves: 26
      }
    },

    {
      id: 2,
      name: 'The Changing Light',
      difficulty: 'Easy',
      difficultyClass: 'diff-easy',
      shortDesc: 'Dynamic Daylight and Shadowlight shift what customers want. Watch the sky and deliver in order.',
      objective: 'Observe the shifting market light and deliver the matching goods to both Merchant Sol and Merchant Luna.',
      briefingTips: [
        'The market alternates between Daylight (Sun) and Shadowlight (Moon) every 8 seconds.',
        'Customer requests change live whenever the light changes! Check their speech bubble before arriving.',
        'If the light shifts while you carry an item, wait for the light to cycle back or swap at another stall.'
      ],
      shadowDelay: 4,
      energyLimit: null,
      timeLimit: null,
      lighting: {
        mode: 'cycle',
        initial: 'daylight',
        cycleSeconds: 8,
        zones: []
      },
      map: [
        '#############',
        '#...........#',
        '#...C...C...#',
        '#...C.......#',
        '#S..........#',
        '#...C...C...#',
        '#...C...C...#',
        '#...........#',
        '#############'
      ],
      stalls: [
        { x: 2, y: 1, item: 'sun_silk' },
        { x: 6, y: 1, item: 'moon_lantern' },
        { x: 6, y: 4, item: 'star_spice' },
        { x: 2, y: 7, item: 'shadow_tea' }
      ],
      customers: [
        {
          id: 'c1',
          name: 'Sol',
          x: 10,
          y: 2,
          requires: { daylight: 'sun_silk', shadowlight: 'moon_lantern' }
        },
        {
          id: 'c2',
          name: 'Luna',
          x: 10,
          y: 6,
          requires: { daylight: 'star_spice', shadowlight: 'shadow_tea' }
        }
      ],
      gates: [],
      switches: [],
      blockers: [],
      stepHints: [],
      starThresholds: {
        threeMaxMistakes: 0,
        threeMinEnergyLeft: 0,
        twoMaxMistakes: 1,
        maxOptimalMoves: 45
      }
    },

    {
      id: 3,
      name: 'Shadow Switches',
      difficulty: 'Medium',
      difficultyClass: 'diff-medium',
      shortDesc: 'Coordinate player and delayed shadow across hold plates, toggle switches, and dual-sync vault locks.',
      objective: 'Use your 4-step delayed Shadow to hold open gates, unlock the Vault twin-lock, and serve all 3 customers.',
      briefingTips: [
        'Hold Plate (Amber): Stays active only while you or your Shadow stands on it. Walk 4 straight steps to Amber Gate!',
        'Toggle Lever (Emerald): Step on it once to permanently unlock the Emerald Shortcut Door.',
        'Twin Plates (Cyan): Both plates (4 steps apart) must be pressed together by you & your Shadow to unlock the Vault!'
      ],
      shadowDelay: 4,
      energyLimit: null,
      timeLimit: null,
      lighting: {
        mode: 'static',
        initial: 'daylight',
        cycleSeconds: 0,
        zones: []
      },
      map: [
        '##############',
        '#......#..#..#',
        '#.........#..#',
        '#..#####..#..#',
        '#S.....#.....#',
        '#.C.......#..#',
        '#......#..#..#',
        '#......#..#..#',
        '#......#..#..#',
        '##############'
      ],
      stalls: [
        { x: 8, y: 1, item: 'sun_silk' },
        { x: 1, y: 7, item: 'moon_lantern' },
        { x: 12, y: 7, item: 'star_spice' }
      ],
      customers: [
        {
          id: 'c1',
          name: 'Kael',
          x: 4,
          y: 5,
          requires: { daylight: 'sun_silk', shadowlight: 'sun_silk' }
        },
        {
          id: 'c2',
          name: 'Lyra',
          x: 12,
          y: 2,
          requires: { daylight: 'moon_lantern', shadowlight: 'moon_lantern' }
        },
        {
          id: 'c3',
          name: 'Orin',
          x: 11,
          y: 5,
          requires: { daylight: 'star_spice', shadowlight: 'star_spice' }
        }
      ],
      gates: [
        { id: 'amber_gate', x: 7, y: 2, color: '#fbbf24', label: 'Amber Gate', type: 'hold' },
        { id: 'emerald_gate', x: 7, y: 5, color: '#34d399', label: 'Emerald Door', type: 'toggle' },
        { id: 'vault_gate', x: 10, y: 4, color: '#22d3ee', label: 'Vault Door', type: 'twin' }
      ],
      switches: [
        { id: 'hold_amber', x: 2, y: 2, kind: 'hold', targetGate: 'amber_gate', color: '#fbbf24' },
        { id: 'toggle_emerald', x: 9, y: 2, kind: 'toggle', targetGate: 'emerald_gate', color: '#34d399' },
        { id: 'twin_1', x: 2, y: 7, kind: 'twin', group: 'vault', targetGate: 'vault_gate', color: '#22d3ee' },
        { id: 'twin_2', x: 6, y: 7, kind: 'twin', group: 'vault', targetGate: 'vault_gate', color: '#22d3ee' }
      ],
      blockers: [],
      stepHints: [
        { x: 3, y: 2 },
        { x: 4, y: 2 },
        { x: 5, y: 2 },
        { x: 6, y: 2 },
        { x: 3, y: 7 },
        { x: 4, y: 7 },
        { x: 5, y: 7 }
      ],
      starThresholds: {
        threeMaxMistakes: 0,
        threeMinEnergyLeft: 0,
        twoMaxMistakes: 1,
        maxOptimalMoves: 68
      }
    },

    {
      id: 4,
      name: 'Market Maze',
      difficulty: 'Medium-Hard',
      difficultyClass: 'diff-medium-hard',
      shortDesc: 'Navigate a patrolled labyrinth with 3 lighting zones, a shadow shortcut gate, and limited Energy.',
      objective: 'Conserve your 68 Movement Energy, dodge patrol carts, adapt to 3 lighting zones, and serve all 3 merchants.',
      briefingTips: [
        'Each move costs 1 Energy. Hitting a moving Patrol Cart knocks you back and drains 8 Energy!',
        'West Wing is permanently Solar, East Wing is Shadowlit, and the Center Plaza cycles light every 7 seconds.',
        'Use the Amber Hold Plate at the center corridor (4 steps before the East Gate) to save vital Energy!'
      ],
      shadowDelay: 4,
      energyLimit: 68,
      timeLimit: null,
      lighting: {
        mode: 'cycle',
        initial: 'daylight',
        cycleSeconds: 7,
        zones: [
          { x1: 1, y1: 1, x2: 4, y2: 9, light: 'daylight', label: 'Solar Wing' },
          { x1: 10, y1: 1, x2: 13, y2: 9, light: 'shadowlight', label: 'Shadow Wing' }
        ]
      },
      map: [
        '###############',
        '#...#.....#...#',
        '#.#.#.###.#.#.#',
        '#S#.........#.#',
        '#.###.#.#.###.#',
        '#.............#',
        '#.###.#.#.###.#',
        '#...#.....#...#',
        '###.#.###.#.###',
        '#.............#',
        '###############'
      ],
      stalls: [
        { x: 1, y: 1, item: 'sun_silk' },
        { x: 1, y: 9, item: 'star_spice' },
        { x: 13, y: 7, item: 'shadow_tea' },
        { x: 13, y: 1, item: 'moon_lantern' }
      ],
      customers: [
        {
          id: 'c1',
          name: 'Vesper',
          x: 3,
          y: 7,
          requires: { daylight: 'sun_silk', shadowlight: 'moon_lantern' }
        },
        {
          id: 'c2',
          name: 'Riven',
          x: 7,
          y: 1,
          requires: { daylight: 'star_spice', shadowlight: 'shadow_tea' }
        },
        {
          id: 'c3',
          name: 'Nyx',
          x: 13,
          y: 5,
          requires: { daylight: 'star_spice', shadowlight: 'moon_lantern' }
        }
      ],
      gates: [
        { id: 'maze_gate', x: 10, y: 5, color: '#fbbf24', label: 'Shortcut Gate', type: 'hold' }
      ],
      switches: [
        { id: 'maze_hold', x: 5, y: 5, kind: 'hold', targetGate: 'maze_gate', color: '#fbbf24' }
      ],
      blockers: [
        { id: 'cart_1', waypoints: [{ x: 5, y: 3 }, { x: 9, y: 3 }], stepSeconds: 0.62, startIndex: 0 },
        { id: 'cart_2', waypoints: [{ x: 3, y: 9 }, { x: 11, y: 9 }], stepSeconds: 0.56, startIndex: 1 }
      ],
      stepHints: [
        { x: 6, y: 5 },
        { x: 7, y: 5 },
        { x: 8, y: 5 },
        { x: 9, y: 5 }
      ],
      starThresholds: {
        threeMaxMistakes: 0,
        threeMinEnergyLeft: 18,
        twoMinEnergyLeft: 7,
        twoMaxMistakes: 1,
        maxOptimalMoves: 68
      }
    },

    {
      id: 5,
      name: 'The Ultimate Shadow Market',
      difficulty: 'Hard',
      difficultyClass: 'diff-hard',
      shortDesc: 'The grand eclipse finale: 5-step shadow delay, switches, vault twin-locks, patrol carts, lighting zones, energy & timer.',
      objective: 'Beat the 120s timer and 105 Energy cap while coordinating your 5-step Shadow to serve all 4 merchants.',
      briefingTips: [
        'Your Shadow now trails 5 steps behind! Walk from the West Hold Plate (1,1) to Amber Gate (4,4) in 5 steps to escape.',
        'Hit the Toggle Lever (10,4) to unlock the Emerald Shortcut, and sync Twin Plates (5,7) & (10,7) to open the East Vault.',
        'Watch the 3 Patrol Carts and shifting lights: NE Alcove is always Solar, Vault South is always Shadowlit!'
      ],
      shadowDelay: 5,
      energyLimit: 105,
      timeLimit: 120,
      lighting: {
        mode: 'cycle',
        initial: 'daylight',
        cycleSeconds: 7.5,
        zones: [
          { x1: 11, y1: 1, x2: 14, y2: 2, light: 'daylight', label: 'Solar Alcove' },
          { x1: 13, y1: 7, x2: 14, y2: 9, light: 'shadowlight', label: 'Eclipse Crypt' }
        ]
      },
      map: [
        '################',
        '#...#..........#',
        '#.#.#.###.#....#',
        '#.#.#.....#.####',
        '#S#.........#..#',
        '#...#.#.#.#....#',
        '#...#.#.#.#.#..#',
        '#...#.......#..#',
        '#####.#####.#..#',
        '#...#.......#..#',
        '################'
      ],
      stalls: [
        { x: 5, y: 1, item: 'sun_silk' },
        { x: 7, y: 3, item: 'star_spice' },
        { x: 14, y: 1, item: 'moon_lantern' },
        { x: 9, y: 9, item: 'shadow_tea' }
      ],
      customers: [
        {
          id: 'c1',
          name: 'Aurelia',
          x: 6,
          y: 1,
          requires: { daylight: 'sun_silk', shadowlight: 'moon_lantern' }
        },
        {
          id: 'c2',
          name: 'Solis',
          x: 13,
          y: 1,
          requires: { daylight: 'star_spice', shadowlight: 'moon_lantern' }
        },
        {
          id: 'c3',
          name: 'Umbra',
          x: 14,
          y: 4,
          requires: { daylight: 'sun_silk', shadowlight: 'moon_lantern' }
        },
        {
          id: 'c4',
          name: 'Noctis',
          x: 14,
          y: 9,
          requires: { daylight: 'star_spice', shadowlight: 'shadow_tea' }
        }
      ],
      gates: [
        { id: 'amber_gate', x: 4, y: 4, color: '#fbbf24', label: 'Amber Gate', type: 'hold' },
        { id: 'emerald_gate', x: 7, y: 5, color: '#34d399', label: 'Emerald Shortcut', type: 'toggle' },
        { id: 'vault_gate', x: 12, y: 5, color: '#22d3ee', label: 'Grand Vault', type: 'twin' }
      ],
      switches: [
        { id: 'hold_west', x: 1, y: 1, kind: 'hold', targetGate: 'amber_gate', color: '#fbbf24' },
        { id: 'toggle_center', x: 10, y: 4, kind: 'toggle', targetGate: 'emerald_gate', color: '#34d399' },
        { id: 'twin_1', x: 5, y: 7, kind: 'twin', group: 'vault', targetGate: 'vault_gate', color: '#22d3ee' },
        { id: 'twin_2', x: 10, y: 7, kind: 'twin', group: 'vault', targetGate: 'vault_gate', color: '#22d3ee' }
      ],
      blockers: [
        { id: 'cart_1', waypoints: [{ x: 5, y: 4 }, { x: 9, y: 4 }], stepSeconds: 0.72, startIndex: 0 },
        { id: 'cart_2', waypoints: [{ x: 5, y: 9 }, { x: 11, y: 9 }], stepSeconds: 0.60, startIndex: 1 },
        { id: 'cart_3', waypoints: [{ x: 11, y: 2 }, { x: 14, y: 2 }], stepSeconds: 0.68, startIndex: 0 }
      ],
      stepHints: [
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 2 },
        { x: 3, y: 3 },
        { x: 3, y: 4 },
        { x: 6, y: 7 },
        { x: 7, y: 7 },
        { x: 8, y: 7 },
        { x: 9, y: 7 }
      ],
      starThresholds: {
        threeMaxMistakes: 0,
        threeMinEnergyLeft: 18,
        threeMinTimeLeft: 25,
        twoMinEnergyLeft: 6,
        twoMaxMistakes: 1,
        maxOptimalMoves: 105
      }
    }
  ];

  global.GameLevels = LEVELS;
})(window);

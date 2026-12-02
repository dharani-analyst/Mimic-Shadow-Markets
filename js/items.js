(function (global) {
  'use strict';

  const ITEMS = {
    sun_silk: {
      id: 'sun_silk',
      name: 'Sun Silk',
      short: 'Silk',
      color: '#fbbf24',
      bg: 'rgba(251, 191, 36, 0.2)',
      symbol: '☀'
    },
    moon_lantern: {
      id: 'moon_lantern',
      name: 'Moon Lantern',
      short: 'Lantern',
      color: '#22d3ee',
      bg: 'rgba(34, 211, 238, 0.2)',
      symbol: '☾'
    },
    star_spice: {
      id: 'star_spice',
      name: 'Star Spice',
      short: 'Spice',
      color: '#fb7185',
      bg: 'rgba(251, 113, 133, 0.2)',
      symbol: '✦'
    },
    shadow_tea: {
      id: 'shadow_tea',
      name: 'Shadow Tea',
      short: 'Tea',
      color: '#c084fc',
      bg: 'rgba(192, 132, 252, 0.2)',
      symbol: '❖'
    }
  };

  global.GameItems = ITEMS;
})(window);

(function (global) {
  'use strict';

  const STORAGE_KEY = 'g1280_mimic_shadow_markets_save_v1';

  function defaultState() {
    return {
      highestUnlocked: 1,
      stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      bestScores: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    };
  }

  let memoryFallback = defaultState();

  function load() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      base.highestUnlocked = Math.max(1, Math.min(5, Number(parsed.highestUnlocked) || 1));
      for (let i = 1; i <= 5; i += 1) {
        base.stars[i] = Math.max(0, Math.min(3, Number(parsed.stars && parsed.stars[i]) || 0));
        base.bestScores[i] = Math.max(0, Number(parsed.bestScores && parsed.bestScores[i]) || 0);
      }
      memoryFallback = base;
      return base;
    } catch (_err) {
      return JSON.parse(JSON.stringify(memoryFallback));
    }
  }

  function save(state) {
    memoryFallback = JSON.parse(JSON.stringify(state));
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota / privacy mode failures; memory fallback stays active.
    }
  }

  function recordLevelWin(levelId, starsEarned, score) {
    const state = load();
    if (levelId < 5 && state.highestUnlocked < levelId + 1) {
      state.highestUnlocked = levelId + 1;
    }
    if (starsEarned > (state.stars[levelId] || 0)) {
      state.stars[levelId] = starsEarned;
    }
    if (score > (state.bestScores[levelId] || 0)) {
      state.bestScores[levelId] = score;
    }
    save(state);
    return state;
  }

  function resetAll() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  global.GameStorage = {
    load,
    save,
    recordLevelWin,
    resetAll
  };
})(window);

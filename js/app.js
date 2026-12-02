(function (global) {
  'use strict';

  const LEVELS = global.GameLevels;
  const ITEMS = global.GameItems;
  const Storage = global.GameStorage;
  const AudioFX = global.GameAudio;

  const screens = {
    menu: document.getElementById('screen-menu'),
    levels: document.getElementById('screen-levels'),
    howto: document.getElementById('screen-howto'),
    game: document.getElementById('screen-game')
  };

  const modals = {
    briefing: document.getElementById('modal-briefing'),
    pause: document.getElementById('modal-pause'),
    victory: document.getElementById('modal-victory'),
    failure: document.getElementById('modal-failure'),
    confirmReset: document.getElementById('modal-confirm-reset')
  };

  const canvas = document.getElementById('game-canvas');
  const renderer = new global.GameRenderer(canvas);
  let saveState = Storage.load();
  let currentLevelIndex = 0;
  let toastTimeout = null;
  let wasPlayingBeforeHelp = false;

  const engine = new global.GameEngine(renderer, {
    onHUDUpdate: updateHUD,
    onToast: showToast,
    onWin: handleLevelWin,
    onLoss: handleLevelLoss
  });

  function showScreen(name) {
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle('active', k === name);
    });
    if (name !== 'game') {
      engine.stopLoop();
      hideAllModals();
    }
    if (name === 'menu') refreshMenuStats();
    if (name === 'levels') renderLevelSelect();
  }

  function hideAllModals() {
    Object.values(modals).forEach((m) => m.classList.add('hidden'));
  }

  function showModal(key) {
    hideAllModals();
    if (modals[key]) modals[key].classList.remove('hidden');
  }

  function showToast(msg) {
    const el = document.getElementById('toast-banner');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.classList.add('hidden');
    }, 2200);
  }

  function refreshMenuStats() {
    saveState = Storage.load();
    const totalStars = Object.values(saveState.stars).reduce((a, b) => a + b, 0);
    const totalScore = Object.values(saveState.bestScores).reduce((a, b) => a + b, 0);

    document.getElementById('menu-unlocked-count').textContent = `${saveState.highestUnlocked} / 5`;
    document.getElementById('menu-stars-count').textContent = `${totalStars} / 15 ★`;
    document.getElementById('menu-total-score').textContent = totalScore.toLocaleString();

    const playBtn = document.getElementById('btn-play-continue');
    const targetLvl = LEVELS[saveState.highestUnlocked - 1] || LEVELS[0];
    playBtn.textContent =
      saveState.highestUnlocked === 1 && totalStars === 0
        ? 'Play Level 1: Shadow Awakening'
        : `Continue (Level ${targetLvl.id}: ${targetLvl.name})`;
  }

  function renderLevelSelect() {
    saveState = Storage.load();
    const totalStars = Object.values(saveState.stars).reduce((a, b) => a + b, 0);
    document.getElementById('levels-stars-badge').textContent = `${totalStars} / 15 ★`;

    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= saveState.highestUnlocked;
      const earned = saveState.stars[lvl.id] || 0;
      const best = saveState.bestScores[lvl.id] || 0;

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;

      let starsHtml = '';
      for (let s = 1; s <= 3; s += 1) {
        starsHtml += s <= earned ? '<span>★</span>' : '<span class="dim">★</span>';
      }

      card.innerHTML = `
        <div>
          <div class="level-card-top">
            <span class="level-num">LEVEL ${lvl.id}</span>
            <span class="diff-tag ${lvl.difficultyClass}">${lvl.difficulty}</span>
          </div>
          <h3>${lvl.name}</h3>
          <p>${lvl.shortDesc}</p>
        </div>
        <div>
          <div class="level-card-meta">
            <div class="card-stars">${starsHtml}</div>
            <span>${best > 0 ? `Best: ${best}` : unlocked ? 'Ready' : 'Locked'}</span>
          </div>
          <button class="btn ${unlocked ? 'btn-primary' : 'btn-secondary'}" style="width:100%;margin-top:10px;" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? `Play Level ${lvl.id}` : `🔒 Clear Level ${lvl.id - 1}`}
          </button>
        </div>
      `;

      const btn = card.querySelector('button');
      if (unlocked) {
        btn.addEventListener('click', () => startLevel(idx, true));
      }
      grid.appendChild(card);
    });
  }

  function startLevel(index, showBriefing = true) {
    currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[currentLevelIndex];
    showScreen('game');
    engine.loadLevel(lvl, showBriefing);
    populateStaticSidePanel(lvl);
    updateHUD(engine);

    if (showBriefing) {
      wasPlayingBeforeHelp = false;
      openBriefingModal(lvl, false);
    } else {
      hideAllModals();
    }
  }

  function openBriefingModal(lvl, isMidLevelHelp) {
    document.getElementById('briefing-badge').textContent = `LEVEL ${lvl.id} • ${lvl.difficulty.toUpperCase()}`;
    document.getElementById('briefing-title').textContent = lvl.name;
    document.getElementById('briefing-desc').textContent = lvl.objective;

    const tipsEl = document.getElementById('briefing-tips');
    tipsEl.innerHTML = lvl.briefingTips
      .map((t, i) => `<div class="briefing-tip"><strong>${i + 1}.</strong><span>${t}</span></div>`)
      .join('');

    const startBtn = document.getElementById('btn-briefing-start');
    startBtn.textContent = isMidLevelHelp ? 'Back to Game' : 'Start Level';
    showModal('briefing');
  }

  function populateStaticSidePanel(lvl) {
    document.getElementById('hud-level-num').textContent = `LEVEL ${lvl.id}`;
    document.getElementById('hud-level-name').textContent = lvl.name;
    document.getElementById('side-objective').textContent = lvl.objective;
    document.getElementById('side-shadow-delay').textContent = `Delay: ${lvl.shadowDelay} steps behind you`;

    const usedItems = new Set();
    lvl.stalls.forEach((s) => usedItems.add(s.item));
    const legendEl = document.getElementById('side-items-legend');
    legendEl.innerHTML = Array.from(usedItems)
      .map((id) => {
        const it = ITEMS[id];
        return `<div class="legend-chip"><span class="legend-swatch" style="background:${it.color}"></span><span>${it.symbol} ${it.name}</span></div>`;
      })
      .join('');
  }

  function updateHUD(eng) {
    if (!eng.level) return;
    const lvl = eng.level;

    // Light indicator
    const lightPill = document.getElementById('hud-light-pill');
    const isShadow = eng.globalLight === 'shadowlight';
    lightPill.className = `light-pill ${isShadow ? 'shadowlight' : 'daylight'}`;
    document.getElementById('hud-light-icon').textContent = isShadow ? '🌙' : '☀️';
    document.getElementById('hud-light-label').textContent = isShadow ? 'SHADOWLIGHT' : 'DAYLIGHT';

    const barWrap = document.getElementById('hud-light-bar-wrap');
    const bar = document.getElementById('hud-light-bar');
    if (lvl.lighting.mode === 'cycle' && lvl.lighting.cycleSeconds > 0) {
      barWrap.classList.remove('hidden');
      const pct = Math.max(0, Math.min(100, (eng.lightTimer / lvl.lighting.cycleSeconds) * 100));
      bar.style.width = `${pct}%`;
    } else {
      barWrap.classList.add('hidden');
    }

    // Carrying
    const carryEl = document.getElementById('hud-carrying');
    if (eng.player.carrying) {
      const it = ITEMS[eng.player.carrying];
      carryEl.textContent = `${it.symbol} ${it.name}`;
      carryEl.style.color = it.color;
    } else {
      carryEl.textContent = 'Empty';
      carryEl.style.color = '#94a3b8';
    }

    // Deliveries
    const deliveredCount = eng.customers.filter((c) => c.delivered).length;
    document.getElementById('hud-deliveries').textContent = `${deliveredCount} / ${eng.customers.length}`;

    // Energy
    const energyBox = document.getElementById('hud-energy-box');
    if (eng.energyLeft !== null) {
      energyBox.classList.remove('hidden');
      document.getElementById('hud-energy').textContent = `${eng.energyLeft} / ${lvl.energyLimit}`;
      energyBox.classList.toggle('warning', eng.energyLeft <= 12);
    } else {
      energyBox.classList.add('hidden');
    }

    // Timer
    const timerBox = document.getElementById('hud-timer-box');
    if (eng.timeLeft !== null) {
      timerBox.classList.remove('hidden');
      const sec = Math.ceil(eng.timeLeft);
      const mins = Math.floor(sec / 60);
      const rem = sec % 60;
      document.getElementById('hud-timer').textContent = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      timerBox.classList.toggle('warning', sec <= 20);
    } else {
      timerBox.classList.add('hidden');
    }

    // Score
    document.getElementById('hud-score').textContent = eng.score;

    // Customer tracker list
    const listEl = document.getElementById('side-customers-list');
    listEl.innerHTML = eng.customers
      .map((c) => {
        const effLight = eng.getTileLight(c.x, c.y);
        const curItem = ITEMS[c.requires[effLight]];
        const hasDiff = c.requires.daylight !== c.requires.shadowlight;
        const altLight = effLight === 'daylight' ? 'shadowlight' : 'daylight';
        const altItem = ITEMS[c.requires[altLight]];
        const altText = hasDiff
          ? `${altLight === 'daylight' ? '☀' : '☾'} ${altItem.name} in ${altLight === 'daylight' ? 'Day' : 'Shadow'}`
          : 'Constant order';

        return `
          <div class="customer-row ${c.delivered ? 'done' : ''}">
            <div class="customer-row-top">
              <span>${c.name}</span>
              <span>${c.delivered ? '✓ Done' : effLight === 'daylight' ? '☀️' : '🌙'}</span>
            </div>
            <div class="customer-req" style="color:${c.delivered ? '#34d399' : curItem.color}">
              ${c.delivered ? 'Order fulfilled' : `Wants: ${curItem.symbol} ${curItem.name}`}
            </div>
            ${c.delivered ? '' : `<div class="customer-alt">${altText}</div>`}
          </div>
        `;
      })
      .join('');
  }

  function handleLevelWin(result) {
    saveState = Storage.recordLevelWin(result.level.id, result.stars, result.totalScore);

    const isFinal = result.level.id === LEVELS.length;
    document.getElementById('victory-badge').textContent = isFinal ? 'CAMPAIGN COMPLETE!' : `LEVEL ${result.level.id} COMPLETE`;
    document.getElementById('victory-title').textContent = isFinal
      ? 'Master of the Shadow Markets!'
      : `${result.level.name} Cleared!`;
    document.getElementById('victory-subtitle').textContent = isFinal
      ? 'You conquered all five shadow marketplaces and mastered every mechanic!'
      : `Level ${result.level.id + 1} (${LEVELS[result.level.id].name}) is now unlocked!`;

    const starEls = document.querySelectorAll('#victory-stars .star');
    starEls.forEach((el, idx) => {
      el.classList.toggle('earned', idx < result.stars);
    });

    const rows = [
      ['Deliveries Score', `+${result.baseScore}`],
      [`Accuracy Bonus (${result.mistakes} mistakes)`, `+${result.accuracyBonus}`],
      [`Efficiency / Energy Bonus (${result.moves} moves)`, `+${result.energyBonus}`]
    ];
    if (result.timeBonus > 0) {
      rows.push([`Time Remaining (${Math.ceil(result.timeLeft)}s)`, `+${result.timeBonus}`]);
    }
    rows.push(['Total Score', `${result.totalScore}`]);

    document.getElementById('victory-breakdown').innerHTML = rows
      .map(
        ([label, val], idx) =>
          `<div class="breakdown-row ${idx === rows.length - 1 ? 'total' : ''}"><span>${label}</span><strong>${val}</strong></div>`
      )
      .join('');

    const nextBtn = document.getElementById('btn-victory-next');
    if (isFinal) {
      nextBtn.textContent = 'View All Levels';
    } else {
      nextBtn.textContent = `Next: Level ${result.level.id + 1} →`;
    }

    showModal('victory');
  }

  function handleLevelLoss(info) {
    document.getElementById('failure-title').textContent = info.title;
    document.getElementById('failure-reason').textContent = info.reason;
    document.getElementById('failure-stats').innerHTML = `
      <div class="breakdown-row"><span>Deliveries Completed</span><strong>${info.delivered} / ${info.totalCustomers}</strong></div>
      <div class="breakdown-row"><span>Moves Taken</span><strong>${info.moves}</strong></div>
      <div class="breakdown-row"><span>Wrong Attempts</span><strong>${info.mistakes}</strong></div>
    `;
    showModal('failure');
  }

  function togglePause() {
    if (!screens.game.classList.contains('active')) return;
    if (engine.status === 'playing') {
      engine.pause();
      document.getElementById('pause-level-title').textContent = `Level ${engine.level.id}: ${engine.level.name}`;
      showModal('pause');
    } else if (engine.status === 'paused' && !modals.pause.classList.contains('hidden')) {
      hideAllModals();
      engine.resume();
    }
  }

  // ==================== BUTTON WIRING ====================
  document.getElementById('btn-play-continue').addEventListener('click', () => {
    saveState = Storage.load();
    startLevel(saveState.highestUnlocked - 1, true);
  });

  document.getElementById('btn-open-levels').addEventListener('click', () => showScreen('levels'));
  document.getElementById('btn-open-howto').addEventListener('click', () => showScreen('howto'));
  document.getElementById('btn-levels-back').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-howto-back').addEventListener('click', () => showScreen('menu'));

  document.getElementById('btn-reset-progress').addEventListener('click', () => showModal('confirmReset'));
  document.getElementById('btn-reset-cancel').addEventListener('click', () => hideAllModals());
  document.getElementById('btn-reset-confirm').addEventListener('click', () => {
    Storage.resetAll();
    hideAllModals();
    refreshMenuStats();
  });

  // HUD Buttons
  document.getElementById('btn-hud-menu').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-hud-pause').addEventListener('click', togglePause);
  document.getElementById('btn-hud-restart').addEventListener('click', () => startLevel(currentLevelIndex, false));
  document.getElementById('btn-hud-mute').addEventListener('click', () => {
    const muted = AudioFX.toggleMute();
    document.getElementById('btn-hud-mute').textContent = muted ? '🔇' : '🔊';
  });
  document.getElementById('btn-hud-help').addEventListener('click', () => {
    if (engine.status === 'playing') {
      wasPlayingBeforeHelp = true;
      engine.pause();
    } else {
      wasPlayingBeforeHelp = false;
    }
    openBriefingModal(engine.level, true);
  });

  // Briefing Modal Buttons
  document.getElementById('btn-briefing-start').addEventListener('click', () => {
    hideAllModals();
    if (engine.status === 'briefing') {
      engine.beginPlay();
    } else if (wasPlayingBeforeHelp) {
      engine.resume();
    }
  });
  document.getElementById('btn-briefing-levels').addEventListener('click', () => showScreen('levels'));

  // Pause Modal Buttons
  document.getElementById('btn-pause-resume').addEventListener('click', () => {
    hideAllModals();
    engine.resume();
  });
  document.getElementById('btn-pause-restart').addEventListener('click', () => startLevel(currentLevelIndex, false));
  document.getElementById('btn-pause-levels').addEventListener('click', () => showScreen('levels'));
  document.getElementById('btn-pause-menu').addEventListener('click', () => showScreen('menu'));

  // Victory Modal Buttons
  document.getElementById('btn-victory-menu').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-victory-replay').addEventListener('click', () => startLevel(currentLevelIndex, false));
  document.getElementById('btn-victory-next').addEventListener('click', () => {
    if (currentLevelIndex + 1 < LEVELS.length) {
      startLevel(currentLevelIndex + 1, true);
    } else {
      showScreen('levels');
    }
  });

  // Failure Modal Buttons
  document.getElementById('btn-failure-menu').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-failure-levels').addEventListener('click', () => showScreen('levels'));
  document.getElementById('btn-failure-retry').addEventListener('click', () => startLevel(currentLevelIndex, false));

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (!screens.game.classList.contains('active')) return;
    const key = e.key;
    const lower = key.toLowerCase();

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(lower)) {
      e.preventDefault();
    }

    if (lower === 'p' || key === 'Escape') {
      togglePause();
      return;
    }
    if (lower === 'r' && (engine.status === 'playing' || engine.status === 'paused' || engine.status === 'lost')) {
      startLevel(currentLevelIndex, false);
      return;
    }
    if (lower === 'm') {
      const muted = AudioFX.toggleMute();
      document.getElementById('btn-hud-mute').textContent = muted ? '🔇' : '🔊';
      return;
    }
    if ((key === 'Enter' || key === ' ') && !modals.briefing.classList.contains('hidden')) {
      document.getElementById('btn-briefing-start').click();
      return;
    }

    engine.handleKeyDown(key);
  });

  window.addEventListener('keyup', (e) => {
    engine.handleKeyUp(e.key);
  });

  window.addEventListener('resize', () => {
    if (screens.game.classList.contains('active') && engine.level) {
      renderer.resize(engine.cols, engine.rows);
    }
  });

  // Boot
  refreshMenuStats();
})(window);

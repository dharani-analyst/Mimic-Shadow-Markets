(function (global) {
  'use strict';

  const ITEMS = global.GameItems;
  const AudioFX = global.GameAudio;

  class GameEngine {
    constructor(renderer, callbacks) {
      this.renderer = renderer;
      this.callbacks = callbacks || {};

      this.status = 'idle'; // 'briefing' | 'playing' | 'paused' | 'won' | 'lost'
      this.level = null;
      this.cols = 0;
      this.rows = 0;
      this.grid = [];

      this.player = null;
      this.shadow = null;
      this.history = [];
      this.gates = [];
      this.switches = [];
      this.customers = [];
      this.blockers = [];
      this.popups = [];

      this.globalLight = 'daylight';
      this.lightTimer = 0;
      this.energyLeft = null;
      this.timeLeft = null;
      this.moves = 0;
      this.mistakes = 0;
      this.score = 0;
      this.hitCooldown = 0;

      this.heldKeys = new Set();
      this.moveRepeatTimer = 0;
      this.rafId = null;
      this.lastFrameTime = 0;
    }

    loadLevel(levelDef, showBriefing = true) {
      this.level = levelDef;
      this.rows = levelDef.map.length;
      this.cols = levelDef.map[0].length;
      this.grid = [];

      let startX = 1;
      let startY = 1;
      for (let y = 0; y < this.rows; y += 1) {
        const row = [];
        for (let x = 0; x < this.cols; x += 1) {
          const ch = levelDef.map[y][x];
          if (ch === 'S') {
            startX = x;
            startY = y;
            row.push('.');
          } else {
            row.push(ch);
          }
        }
        this.grid.push(row);
      }

      this.player = {
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        drawX: startX,
        drawY: startY,
        dirX: 1,
        dirY: 0,
        carrying: null,
        hitFlash: 0
      };

      this.history = [{ x: startX, y: startY }];
      this.shadow = {
        active: false,
        x: startX,
        y: startY,
        drawX: startX,
        drawY: startY
      };

      this.gates = (levelDef.gates || []).map((g) => ({
        ...g,
        open: false,
        permanentlyOpen: false
      }));

      this.switches = (levelDef.switches || []).map((s) => ({
        ...s,
        pressed: false,
        latched: false
      }));

      this.customers = (levelDef.customers || []).map((c) => ({
        ...c,
        delivered: false
      }));

      this.blockers = (levelDef.blockers || []).map((b) => {
        const wp0 = b.waypoints[0];
        const wp1 = b.waypoints[1];
        const dist = Math.abs(wp1.x - wp0.x) + Math.abs(wp1.y - wp0.y);
        const startT = b.startIndex ? dist : 0;
        const pos = this.sampleBlockerPos(b.waypoints, startT, dist);
        return {
          ...b,
          dist,
          elapsed: startT * b.stepSeconds,
          x: Math.round(pos.x),
          y: Math.round(pos.y),
          drawX: pos.x,
          drawY: pos.y
        };
      });

      this.popups = [];
      this.globalLight = levelDef.lighting.initial || 'daylight';
      this.lightTimer = levelDef.lighting.cycleSeconds || 0;
      this.energyLeft = levelDef.energyLimit;
      this.timeLeft = levelDef.timeLimit;
      this.moves = 0;
      this.mistakes = 0;
      this.score = 0;
      this.hitCooldown = 0;
      this.heldKeys.clear();
      this.moveRepeatTimer = 0;

      this.status = showBriefing ? 'briefing' : 'playing';
      this.renderer.resize(this.cols, this.rows);
      this.evaluateSwitchesAndGates(false);
      this.emitHUD();
      this.startLoop();
    }

    sampleBlockerPos(waypoints, stepProgress, dist) {
      if (dist <= 0) return { x: waypoints[0].x, y: waypoints[0].y };
      const cycle = dist * 2;
      const m = ((stepProgress % cycle) + cycle) % cycle;
      const t = m <= dist ? m / dist : (cycle - m) / dist;
      return {
        x: waypoints[0].x + (waypoints[1].x - waypoints[0].x) * t,
        y: waypoints[0].y + (waypoints[1].y - waypoints[0].y) * t
      };
    }

    startLoop() {
      if (this.rafId !== null) return;
      this.lastFrameTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
        this.lastFrameTime = now;
        this.update(dt, now / 1000);
        this.renderer.render(this, now / 1000);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    beginPlay() {
      if (this.status === 'briefing') {
        this.status = 'playing';
        this.emitHUD();
      }
    }

    pause() {
      if (this.status === 'playing') {
        this.status = 'paused';
        this.heldKeys.clear();
        this.emitHUD();
      }
    }

    resume() {
      if (this.status === 'paused') {
        this.status = 'playing';
        this.emitHUD();
      }
    }

    getTileLight(x, y) {
      const zones = (this.level && this.level.lighting && this.level.lighting.zones) || [];
      for (const z of zones) {
        if (x >= z.x1 && x <= z.x2 && y >= z.y1 && y <= z.y2) {
          return z.light;
        }
      }
      return this.globalLight;
    }

    getShadowTrail() {
      const delay = this.level.shadowDelay;
      const start = Math.max(0, this.history.length - 1 - delay);
      return this.history.slice(start);
    }

    addPopup(x, y, text, color) {
      this.popups.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
    }

    notifyToast(msg) {
      if (this.callbacks.onToast) this.callbacks.onToast(msg);
    }

    emitHUD() {
      if (this.callbacks.onHUDUpdate) this.callbacks.onHUDUpdate(this);
    }

    handleKeyDown(key) {
      if (this.status !== 'playing') return;
      const dir = this.keyToDir(key);
      if (!dir) return;
      if (!this.heldKeys.has(key)) {
        this.heldKeys.add(key);
        this.tryMove(dir.dx, dir.dy);
        this.moveRepeatTimer = 0.19;
      }
    }

    handleKeyUp(key) {
      this.heldKeys.delete(key);
    }

    keyToDir(key) {
      switch (key.toLowerCase()) {
        case 'w':
        case 'arrowup':
          return { dx: 0, dy: -1 };
        case 's':
        case 'arrowdown':
          return { dx: 0, dy: 1 };
        case 'a':
        case 'arrowleft':
          return { dx: -1, dy: 0 };
        case 'd':
        case 'arrowright':
          return { dx: 1, dy: 0 };
        default:
          return null;
      }
    }

    isBlockedTile(x, y) {
      if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return true;
      const ch = this.grid[y][x];
      if (ch === '#' || ch === 'C') return true;
      const gate = this.gates.find((g) => g.x === x && g.y === y);
      if (gate && !gate.open) return true;
      return false;
    }

    tryMove(dx, dy) {
      if (this.status !== 'playing') return false;

      this.player.dirX = dx;
      this.player.dirY = dy;

      const nx = this.player.x + dx;
      const ny = this.player.y + dy;

      if (this.isBlockedTile(nx, ny)) {
        const closedGate = this.gates.find((g) => g.x === nx && g.y === ny && !g.open);
        if (closedGate) {
          this.notifyToast(`${closedGate.label} is locked! Activate its switch.`);
          AudioFX.wrong();
        }
        return false;
      }

      this.player.prevX = this.player.x;
      this.player.prevY = this.player.y;
      this.player.x = nx;
      this.player.y = ny;
      this.moves += 1;

      if (this.energyLeft !== null) {
        this.energyLeft = Math.max(0, this.energyLeft - 1);
      }

      // Update delayed shadow mimic
      this.history.push({ x: nx, y: ny });
      const delay = this.level.shadowDelay;
      if (this.history.length - 1 >= delay) {
        const shPos = this.history[this.history.length - 1 - delay];
        this.shadow.active = true;
        this.shadow.x = shPos.x;
        this.shadow.y = shPos.y;
      }

      AudioFX.step();

      // Evaluate switches/plates before interactions
      this.evaluateSwitchesAndGates(true);

      // Check stall pickup / swap
      const stall = this.level.stalls.find((s) => s.x === nx && s.y === ny);
      if (stall) {
        if (this.player.carrying !== stall.item) {
          this.player.carrying = stall.item;
          const item = ITEMS[stall.item];
          AudioFX.pickup();
          this.addPopup(nx, ny, `+ ${item.name}`, item.color);
          this.notifyToast(`Picked up ${item.name}`);
        }
      }

      // Check customer delivery
      const cust = this.customers.find((c) => c.x === nx && c.y === ny && !c.delivered);
      if (cust) {
        const effLight = this.getTileLight(cust.x, cust.y);
        const neededId = cust.requires[effLight];
        const neededItem = ITEMS[neededId];

        if (this.player.carrying === neededId) {
          cust.delivered = true;
          this.player.carrying = null;
          this.score += 250;
          AudioFX.deliver();
          this.addPopup(nx, ny, `+250 Delivered!`, '#34d399');
          this.notifyToast(`Delivered ${neededItem.name} to ${cust.name}!`);
        } else if (this.player.carrying !== null) {
          this.mistakes += 1;
          this.score = Math.max(0, this.score - 40);
          AudioFX.wrong();
          const lightText = effLight === 'daylight' ? 'Daylight' : 'Shadowlight';
          this.addPopup(nx, ny, `Wrong Item!`, '#fb7185');
          this.notifyToast(`${cust.name} wants ${neededItem.name} in ${lightText}!`);
        } else {
          const lightText = effLight === 'daylight' ? 'Daylight' : 'Shadowlight';
          this.notifyToast(`${cust.name} needs ${neededItem.name} (${lightText})`);
        }
      }

      // Check blocker collision immediately on step
      this.checkBlockerCollision();

      // Check win / out-of-energy loss
      if (this.customers.every((c) => c.delivered)) {
        this.handleWin();
        return true;
      }

      if (this.energyLeft !== null && this.energyLeft <= 0 && this.status === 'playing') {
        this.handleLoss('Out of Energy', 'You ran out of movement energy before finishing all deliveries.');
        return true;
      }

      this.emitHUD();
      return true;
    }

    evaluateSwitchesAndGates(playSounds) {
      const px = this.player.x;
      const py = this.player.y;
      const sx = this.shadow.active ? this.shadow.x : -999;
      const sy = this.shadow.active ? this.shadow.y : -999;

      for (const sw of this.switches) {
        const playerOn = sw.x === px && sw.y === py;
        const shadowOn = sw.x === sx && sw.y === sy;

        if (sw.kind === 'echo') {
          if (shadowOn && !sw.latched) {
            sw.latched = true;
            const gate = this.gates.find((g) => g.id === sw.targetGate);
            if (gate && !gate.permanentlyOpen) {
              gate.permanentlyOpen = true;
              gate.open = true;
              if (playSounds) {
                AudioFX.unlock();
                this.addPopup(gate.x, gate.y, 'Gate Unlocked!', gate.color);
                this.notifyToast('Your Shadow stepped on the Echo Pad! Gate unlocked.');
              }
            }
          }
          sw.pressed = shadowOn || sw.latched;
        } else if (sw.kind === 'toggle') {
          if ((playerOn || shadowOn) && !sw.latched) {
            sw.latched = true;
            const gate = this.gates.find((g) => g.id === sw.targetGate);
            if (gate && !gate.permanentlyOpen) {
              gate.permanentlyOpen = true;
              gate.open = true;
              if (playSounds) {
                AudioFX.switchClick();
                this.addPopup(gate.x, gate.y, 'Shortcut Open!', gate.color);
                this.notifyToast(`${gate.label} permanently opened!`);
              }
            }
          }
          sw.pressed = sw.latched;
        } else {
          sw.pressed = playerOn || shadowOn;
        }
      }

      // Evaluate Twin-Plate groups
      const twinGroups = {};
      for (const sw of this.switches) {
        if (sw.kind === 'twin') {
          if (!twinGroups[sw.group]) twinGroups[sw.group] = [];
          twinGroups[sw.group].push(sw);
        }
      }
      for (const groupName of Object.keys(twinGroups)) {
        const groupSwitches = twinGroups[groupName];
        if (groupSwitches.length > 0 && groupSwitches.every((s) => s.pressed)) {
          const gateId = groupSwitches[0].targetGate;
          const gate = this.gates.find((g) => g.id === gateId);
          if (gate && !gate.permanentlyOpen) {
            gate.permanentlyOpen = true;
            gate.open = true;
            if (playSounds) {
              AudioFX.unlock();
              this.addPopup(gate.x, gate.y, 'Vault Unlocked!', gate.color);
              this.notifyToast(`Twin Lock synced! ${gate.label} unlocked!`);
            }
          }
        }
      }

      // Evaluate Hold Gates
      for (const gate of this.gates) {
        if (gate.permanentlyOpen) {
          gate.open = true;
          continue;
        }
        if (gate.type === 'hold') {
          const heldBySwitch = this.switches.some((s) => s.targetGate === gate.id && s.pressed);
          const playerInsideGate = this.player.x === gate.x && this.player.y === gate.y;
          const wasOpen = gate.open;
          gate.open = heldBySwitch || playerInsideGate;
          if (!wasOpen && gate.open && playSounds) {
            AudioFX.switchClick();
            this.addPopup(gate.x, gate.y, 'Gate Open!', gate.color);
          }
        }
      }
    }

    checkBlockerCollision() {
      if (this.hitCooldown > 0 || this.status !== 'playing') return;
      for (const b of this.blockers) {
        if (b.x === this.player.x && b.y === this.player.y) {
          this.hitCooldown = 0.9;
          this.player.hitFlash = 0.65;
          AudioFX.hit();

          // Knock player back to previous safe tile if unobstructed
          if (!this.isBlockedTile(this.player.prevX, this.player.prevY)) {
            this.player.x = this.player.prevX;
            this.player.y = this.player.prevY;
          }

          if (this.energyLeft !== null) {
            this.energyLeft = Math.max(0, this.energyLeft - 8);
            this.addPopup(this.player.x, this.player.y, '-8 Energy!', '#fb7185');
            this.notifyToast('Hit by Patrol Cart! -8 Energy');
            if (this.energyLeft <= 0) {
              this.handleLoss('Out of Energy', 'A Patrol Cart drained your remaining movement energy!');
              return;
            }
          } else {
            this.score = Math.max(0, this.score - 50);
            this.addPopup(this.player.x, this.player.y, '-50 Pts!', '#fb7185');
          }
          this.emitHUD();
          break;
        }
      }
    }

    update(dt) {
      // Smooth character interpolation even on win/pause transitions
      const lerpSpeed = Math.min(1, dt * 18);
      if (this.player) {
        this.player.drawX += (this.player.x - this.player.drawX) * lerpSpeed;
        this.player.drawY += (this.player.y - this.player.drawY) * lerpSpeed;
        if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
      }
      if (this.shadow) {
        this.shadow.drawX += (this.shadow.x - this.shadow.drawX) * lerpSpeed;
        this.shadow.drawY += (this.shadow.y - this.shadow.drawY) * lerpSpeed;
      }

      // Floating popups
      for (let i = this.popups.length - 1; i >= 0; i -= 1) {
        this.popups[i].life -= dt;
        if (this.popups[i].life <= 0) this.popups.splice(i, 1);
      }

      if (this.status !== 'playing') return;

      if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

      // Held key step repeat
      if (this.heldKeys.size > 0) {
        this.moveRepeatTimer -= dt;
        if (this.moveRepeatTimer <= 0) {
          const lastKey = Array.from(this.heldKeys).pop();
          const dir = this.keyToDir(lastKey);
          if (dir) this.tryMove(dir.dx, dir.dy);
          this.moveRepeatTimer = 0.145;
        }
      }

      // Dynamic lighting cycle
      if (this.level.lighting.mode === 'cycle' && this.level.lighting.cycleSeconds > 0) {
        this.lightTimer -= dt;
        if (this.lightTimer <= 0) {
          this.lightTimer += this.level.lighting.cycleSeconds;
          this.globalLight = this.globalLight === 'daylight' ? 'shadowlight' : 'daylight';
          AudioFX.lightShift(this.globalLight === 'shadowlight');
          const label = this.globalLight === 'daylight' ? '☀ Daylight Active' : '☾ Shadowlight Active';
          this.notifyToast(`Light Shifted: ${label}`);
        }
      }

      // Moving patrol carts
      for (const b of this.blockers) {
        b.elapsed += dt;
        const stepProg = b.elapsed / b.stepSeconds;
        const pos = this.sampleBlockerPos(b.waypoints, stepProg, b.dist);
        b.drawX = pos.x;
        b.drawY = pos.y;
        b.x = Math.round(pos.x);
        b.y = Math.round(pos.y);
      }
      this.checkBlockerCollision();
      if (this.status !== 'playing') return;

      // Countdown timer
      if (this.timeLeft !== null) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        if (this.timeLeft <= 0) {
          this.handleLoss('Time Expired', 'The marketplace eclipse timer ran out before all deliveries were finished.');
          return;
        }
      }

      this.emitHUD();
    }

    handleWin() {
      this.status = 'won';
      this.heldKeys.clear();
      AudioFX.victory();

      const th = this.level.starThresholds;
      const baseScore = this.customers.length * 250;
      const accuracyBonus = this.mistakes === 0 ? 300 : Math.max(0, 150 - this.mistakes * 75);
      const energyBonus = this.energyLeft !== null ? this.energyLeft * 12 : Math.max(0, (th.maxOptimalMoves - this.moves) * 8);
      const timeBonus = this.timeLeft !== null ? Math.round(this.timeLeft * 5) : 0;
      const totalScore = Math.max(100, this.score + accuracyBonus + energyBonus + timeBonus);

      let stars = 1;
      const meetsThreeEnergy = this.energyLeft === null || this.energyLeft >= (th.threeMinEnergyLeft || 0);
      const meetsThreeTime = this.timeLeft === null || this.timeLeft >= (th.threeMinTimeLeft || 0);
      const meetsTwoEnergy = this.energyLeft === null || this.energyLeft >= (th.twoMinEnergyLeft || 0);

      if (
        this.mistakes <= th.threeMaxMistakes &&
        meetsThreeEnergy &&
        meetsThreeTime &&
        this.moves <= th.maxOptimalMoves
      ) {
        stars = 3;
      } else if (this.mistakes <= th.twoMaxMistakes && meetsTwoEnergy) {
        stars = 2;
      }

      this.emitHUD();
      if (this.callbacks.onWin) {
        this.callbacks.onWin({
          level: this.level,
          stars,
          totalScore,
          baseScore,
          accuracyBonus,
          energyBonus,
          timeBonus,
          moves: this.moves,
          mistakes: this.mistakes,
          energyLeft: this.energyLeft,
          timeLeft: this.timeLeft
        });
      }
    }

    handleLoss(title, reason) {
      this.status = 'lost';
      this.heldKeys.clear();
      AudioFX.failure();
      this.emitHUD();
      if (this.callbacks.onLoss) {
        this.callbacks.onLoss({
          level: this.level,
          title,
          reason,
          delivered: this.customers.filter((c) => c.delivered).length,
          totalCustomers: this.customers.length,
          moves: this.moves,
          mistakes: this.mistakes,
          score: this.score
        });
      }
    }
  }

  global.GameEngine = GameEngine;
})(window);

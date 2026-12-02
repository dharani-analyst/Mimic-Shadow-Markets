(function (global) {
  'use strict';

  const AudioFX = {
    ctx: null,
    muted: false,

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return null;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    tone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    step() {
      this.tone(190, 0.055, 'triangle', 0.045);
    },

    pickup() {
      this.tone(520, 0.09, 'sine', 0.08, 0);
      this.tone(740, 0.12, 'sine', 0.08, 0.06);
    },

    deliver() {
      this.tone(523.25, 0.1, 'triangle', 0.09, 0);
      this.tone(659.25, 0.1, 'triangle', 0.09, 0.07);
      this.tone(783.99, 0.16, 'triangle', 0.1, 0.14);
    },

    wrong() {
      this.tone(210, 0.12, 'sawtooth', 0.06, 0);
      this.tone(165, 0.16, 'sawtooth', 0.06, 0.09);
    },

    switchClick() {
      this.tone(440, 0.07, 'square', 0.045, 0);
      this.tone(660, 0.09, 'triangle', 0.06, 0.05);
    },

    unlock() {
      this.tone(440, 0.1, 'sine', 0.08, 0);
      this.tone(554.37, 0.1, 'sine', 0.08, 0.07);
      this.tone(659.25, 0.14, 'sine', 0.09, 0.14);
      this.tone(880, 0.22, 'sine', 0.09, 0.22);
    },

    lightShift(toShadow) {
      if (toShadow) {
        this.tone(420, 0.18, 'sine', 0.05, 0);
        this.tone(310, 0.22, 'sine', 0.05, 0.08);
      } else {
        this.tone(330, 0.16, 'sine', 0.05, 0);
        this.tone(495, 0.2, 'sine', 0.05, 0.08);
      }
    },

    hit() {
      this.tone(130, 0.18, 'sawtooth', 0.09, 0);
      this.tone(95, 0.22, 'square', 0.07, 0.06);
    },

    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => this.tone(n, 0.22, 'triangle', 0.1, idx * 0.09));
    },

    failure() {
      const notes = [330, 293.66, 246.94, 196];
      notes.forEach((n, idx) => this.tone(n, 0.22, 'sawtooth', 0.065, idx * 0.11));
    },

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }
  };

  global.GameAudio = AudioFX;
})(window);

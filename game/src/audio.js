// Ashfall Duel — synthesized sound effects. No audio files, no network: every
// sound is built from oscillators at run time, and only after a user gesture.
'use strict';

const SoundFX = {
  ctx: null,
  enabled: true,

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch (e) {
      return false;
    }
  },

  unlock() {
    if (this.ensure() && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled || !this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) { /* sound is decoration; never break the game */ }
  },

  noise(dur, vol, lowpass) {
    if (!this.enabled || !this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
    } catch (e) { /* sound is decoration; never break the game */ }
  },

  swing() { this.noise(0.09, 0.10, 2400); },
  hit() { this.tone(170, 0.10, 'square', 0.22, 60); this.noise(0.08, 0.22, 1200); },
  heavyHit() { this.tone(120, 0.16, 'square', 0.28, 45); this.noise(0.14, 0.30, 900); },
  block() { this.tone(620, 0.06, 'triangle', 0.16, 420); },
  jump() { this.tone(280, 0.12, 'sine', 0.10, 520); },
  blast() { this.noise(0.35, 0.22, 3200); this.tone(220, 0.30, 'sawtooth', 0.12, 90); },
  roundStart() { this.tone(440, 0.12, 'triangle', 0.18); setTimeout(() => this.tone(660, 0.18, 'triangle', 0.18), 130); },
  ko() { this.tone(90, 0.5, 'sawtooth', 0.30, 35); this.noise(0.5, 0.32, 500); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.16), i * 120)); },
};

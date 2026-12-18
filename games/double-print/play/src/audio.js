// Yo / Japanese pentatonic scale frequencies (D4 -> D6)
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  ready() {
    return !this.muted && this.ctx !== null && this.ctx.state === 'running';
  }

  playStamp(streak = 1) {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;

    // 1. Crisp wooden hanko thock (short filtered triangle + click)
    const thock = this.ctx.createOscillator();
    const thockGain = this.ctx.createGain();
    thock.type = 'triangle';
    thock.frequency.setValueAtTime(190, now);
    thock.frequency.exponentialRampToValueAtTime(64, now + 0.065);
    thockGain.gain.setValueAtTime(0.28, now);
    thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    thock.connect(thockGain).connect(this.ctx.destination);
    thock.start(now);
    thock.stop(now + 0.08);

    // 2. Warm Japanese pentatonic harmonic chime rising with streak
    const noteIndex = Math.min(Math.max(0, streak - 1), PENTATONIC_HZ.length - 1);
    const freq = PENTATONIC_HZ[noteIndex];

    const chime = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    chime.type = 'sine';
    overtone.type = 'triangle';
    chime.frequency.setValueAtTime(freq, now + 0.02);
    overtone.frequency.setValueAtTime(freq * 2, now + 0.02);

    gain.gain.setValueAtTime(0.0001, now + 0.015);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.05, now + 0.02);
    overGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.28);

    chime.connect(gain).connect(this.ctx.destination);
    overtone.connect(overGain).connect(this.ctx.destination);
    chime.start(now + 0.015);
    overtone.start(now + 0.015);
    chime.stop(now + 0.54);
    overtone.stop(now + 0.3);
  }

  playMiss() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(76, now + 0.14);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter).connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playHint() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const freqs = [587.33, 880.0, 1174.66];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      const amp = 0.12 / (idx + 1);
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.85 - idx * 0.15);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  playTick(urgent = false) {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(urgent ? 940 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.032);
    gain.gain.setValueAtTime(urgent ? 0.085 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  playPlateClear() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 440.0, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  playTimeUp() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const freqs = [146.83, 220.0];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 1.1);
      gain.gain.setValueAtTime(idx === 0 ? 0.2 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }
}

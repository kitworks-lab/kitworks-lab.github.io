// Glassworks: Kiln & Shard — Procedural Web Audio Synthesizer

export class GlassworksAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, dur, type = 'triangle', gainVal = 0.12, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, gainVal = 0.08, highpass = 1200) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playCardSnap() {
    this.tone(420, 260, 0.07, 'triangle', 0.09);
  }

  playStrike() {
    this.tone(240, 82, 0.16, 'sawtooth', 0.12);
    this.noise(0.11, 0.09, 900);
  }

  playShatter() {
    this.tone(1320, 740, 0.24, 'sine', 0.12, 0);
    this.tone(1760, 990, 0.2, 'triangle', 0.09, 0.03);
    this.tone(2200, 1480, 0.18, 'sine', 0.07, 0.06);
    this.noise(0.18, 0.12, 2200);
  }

  playWard() {
    this.tone(587, 880, 0.18, 'sine', 0.1);
    this.tone(880, 1174, 0.22, 'triangle', 0.07, 0.04);
  }

  playHeatSurge() {
    this.tone(180, 380, 0.22, 'sawtooth', 0.09);
    this.noise(0.18, 0.06, 600);
  }

  playTurnBell() {
    this.tone(523, 523, 0.28, 'sine', 0.1);
    this.tone(784, 784, 0.34, 'triangle', 0.06, 0.06);
  }

  playCoin() {
    this.tone(1046, 1568, 0.12, 'sine', 0.09);
  }

  playVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, n, 0.35, 'triangle', 0.11, i * 0.09));
  }

  playDefeat() {
    const notes = [330, 293, 247, 196];
    notes.forEach((n, i) => this.tone(n, n * 0.94, 0.32, 'sawtooth', 0.08, i * 0.11));
  }
}

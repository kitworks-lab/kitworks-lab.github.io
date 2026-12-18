export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ready = false;
    this.master = null;
  }

  unlock() {
    if (this.ready || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.32;
      master.connect(ctx.destination);
      this.master = master;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      filter.Q.value = 2.4;
      const engGain = ctx.createGain();
      engGain.gain.value = 0.0001;
      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 90;
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 180;
      osc1.connect(filter); osc2.connect(filter);
      filter.connect(engGain); engGain.connect(master);
      osc1.start(); osc2.start();
      this.engineOsc1 = osc1; this.engineOsc2 = osc2;
      this.engineFilter = filter; this.engineGain = engGain;

      const bufSize = ctx.sampleRate * 1.5;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      const mkNoise = (type, freq, q) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf; src.loop = true;
        const flt = ctx.createBiquadFilter();
        flt.type = type; flt.frequency.value = freq;
        if (q) flt.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(flt); flt.connect(g); g.connect(master);
        src.start();
        return { flt, g };
      };
      const sc = mkNoise('bandpass', 1350, 6.5);
      const sp = mkNoise('highpass', 2200, 0);
      this.screechFilter = sc.flt; this.screechGain = sc.g; this.scrapeGain = sp.g;
      this.ready = true;
    } catch {
      this.ready = false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.32, this.ctx.currentTime, 0.03);
    return this.muted;
  }

  updateCar(car, active) {
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!active || !car) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.screechGain.gain.setTargetAtTime(0.0001, now, 0.05);
      this.scrapeGain.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }
    const freq = (car.cls.pitchBase || 95) * (0.65 + car.rpm * 1.95 + (car.gear - 1) * 0.12);
    this.engineOsc1.frequency.setTargetAtTime(freq, now, 0.03);
    this.engineOsc2.frequency.setTargetAtTime(freq * 1.995, now, 0.03);
    this.engineFilter.frequency.setTargetAtTime(240 + car.rpm * 960 + car.throttle * 340, now, 0.04);
    this.engineGain.gain.setTargetAtTime(0.11 + car.throttle * 0.1 + car.rpm * 0.06, now, 0.04);

    const screech = car.surface === 'tarmac' || car.surface === 'kerb'
      ? Math.min(1, car.driftIntensity * 0.9 + Math.max(0, Math.abs(car.lateralSpeed) - 65) / 180) : 0;
    this.screechFilter.frequency.setTargetAtTime(1150 + screech * 420, now, 0.05);
    this.screechGain.gain.setTargetAtTime(screech * 0.12, now, 0.04);
    this.scrapeGain.gain.setTargetAtTime(car.scrapeIntensity * 0.16, now, 0.02);
  }

  playTone(freq, duration = 0.14, type = 'triangle', gainVal = 0.22, delay = 0) {
    if (!this.ready || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + duration + 0.02);
  }

  playStartBeep(isGo = false) {
    if (isGo) { this.playTone(880, 0.34, 'triangle', 0.28); this.playTone(1320, 0.28, 'sine', 0.18, 0.02); }
    else this.playTone(440, 0.15, 'triangle', 0.22);
  }
  playGearPop() { this.playTone(115, 0.065, 'sawtooth', 0.12); }
  playLapChime() { this.playTone(659.25, 0.14, 'triangle', 0.2, 0); this.playTone(987.77, 0.22, 'triangle', 0.22, 0.09); }
  playFinishFanfare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.playTone(f, 0.26, 'triangle', 0.24, i * 0.1)); }
}

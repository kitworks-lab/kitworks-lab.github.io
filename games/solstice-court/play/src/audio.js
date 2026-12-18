// Procedural Web Audio API foley & musical chimes — 100% offline, zero external audio assets.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNoiseBurst({ duration = 0.08, freq = 1400, q = 1.6, gain = 0.11, type = 'bandpass', startOffset = 0 }) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + startOffset;
    const frames = Math.max(1, Math.floor(c.sampleRate * duration));
    const buf = c.createBuffer(1, frames, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (frames * 0.42));
    }

    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);

    const g = c.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  function playTone({ freq = 440, endFreq = null, duration = 0.18, gain = 0.09, wave = 'triangle', startOffset = 0 }) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + startOffset;

    const osc = c.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    setMuted(flag) {
      muted = Boolean(flag);
    },
    hover() {
      playTone({ freq: 860, endFreq: 980, duration: 0.04, gain: 0.025, wave: 'sine' });
    },
    cardDeal() {
      playNoiseBurst({ duration: 0.09, freq: 1900, q: 1.2, gain: 0.08 });
    },
    cardPlace() {
      playNoiseBurst({ duration: 0.06, freq: 520, q: 0.9, gain: 0.13, type: 'lowpass' });
      playTone({ freq: 165, endFreq: 78, duration: 0.09, gain: 0.09, wave: 'triangle' });
    },
    cardRecall() {
      playNoiseBurst({ duration: 0.06, freq: 1400, q: 1.4, gain: 0.06 });
      playTone({ freq: 420, endFreq: 320, duration: 0.07, gain: 0.04, wave: 'sine' });
    },
    comboLock() {
      playTone({ freq: 523.25, duration: 0.22, gain: 0.07, wave: 'triangle', startOffset: 0.0 });
      playTone({ freq: 659.25, duration: 0.24, gain: 0.07, wave: 'triangle', startOffset: 0.055 });
      playTone({ freq: 783.99, duration: 0.30, gain: 0.08, wave: 'sine', startOffset: 0.11 });
    },
    sealToggle(active) {
      if (active) {
        playTone({ freq: 392, duration: 0.22, gain: 0.08, wave: 'triangle', startOffset: 0 });
        playTone({ freq: 587.33, duration: 0.32, gain: 0.09, wave: 'sine', startOffset: 0.06 });
      } else {
        playTone({ freq: 440, endFreq: 310, duration: 0.14, gain: 0.06, wave: 'triangle' });
      }
    },
    flipReserve() {
      playNoiseBurst({ duration: 0.1, freq: 2400, q: 1.6, gain: 0.09 });
      playTone({ freq: 340, endFreq: 510, duration: 0.12, gain: 0.05, wave: 'triangle' });
    },
    clashHit(heavy = false) {
      playTone({ freq: heavy ? 130 : 160, endFreq: 48, duration: heavy ? 0.24 : 0.16, gain: heavy ? 0.16 : 0.11, wave: 'sawtooth' });
      playNoiseBurst({ duration: 0.11, freq: 700, q: 0.8, gain: heavy ? 0.15 : 0.1, type: 'lowpass' });
      if (heavy) {
        playTone({ freq: 660, endFreq: 880, duration: 0.18, gain: 0.05, wave: 'triangle', startOffset: 0.04 });
      }
    },
    wardShield() {
      playTone({ freq: 698.46, duration: 0.18, gain: 0.055, wave: 'sine' });
      playTone({ freq: 1046.5, duration: 0.24, gain: 0.05, wave: 'sine', startOffset: 0.04 });
    },
    victory() {
      const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((n, idx) => {
        playTone({ freq: n, duration: 0.42, gain: 0.08, wave: 'triangle', startOffset: idx * 0.085 });
      });
    },
    defeat() {
      playTone({ freq: 220, endFreq: 196, duration: 0.48, gain: 0.1, wave: 'sawtooth', startOffset: 0 });
      playTone({ freq: 146.83, endFreq: 130.81, duration: 0.65, gain: 0.11, wave: 'triangle', startOffset: 0.18 });
    },
  };
}

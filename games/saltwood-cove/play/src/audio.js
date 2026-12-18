// Zero-asset procedural Web Audio sound synthesizer with safe headless fallback.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gainVal = 0.08, endFreq = null, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, cutoff, gainVal = 0.06, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(1.1, now);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  return {
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    isMuted() {
      return muted;
    },
    unlock() {
      ensureContext();
    },
    playCast() {
      noiseBurst(0.22, 1150, 0.07);
      tone(290, 0.16, 'triangle', 0.04, 520);
    },
    playSplash() {
      noiseBurst(0.28, 720, 0.09);
      tone(190, 0.18, 'sine', 0.06, 95);
    },
    playTwitch() {
      tone(420, 0.07, 'sine', 0.03, 560);
    },
    playNibble() {
      tone(520, 0.08, 'sine', 0.045, 440);
    },
    playStrike() {
      noiseBurst(0.24, 980, 0.1);
      tone(587.3, 0.11, 'triangle', 0.09, 640);
      tone(880, 0.18, 'triangle', 0.09, 920, 0.08);
    },
    playHookSet() {
      noiseBurst(0.18, 1280, 0.09);
      tone(330, 0.14, 'sawtooth', 0.05, 520);
    },
    playSpook() {
      tone(260, 0.18, 'sine', 0.05, 160);
    },
    playReelTick(tensionNorm = 0.4) {
      const pitch = 780 + Math.min(1, Math.max(0, tensionNorm)) * 780;
      tone(pitch, 0.025, 'square', 0.018);
    },
    playLineSnap() {
      noiseBurst(0.16, 2100, 0.11);
      tone(420, 0.28, 'sawtooth', 0.06, 90);
    },
    playCatchFanfare(isTrophy = false) {
      const notes = isTrophy ? [392, 493.88, 587.33, 783.99] : [392, 493.88, 587.33];
      notes.forEach((freq, i) => {
        tone(freq, 0.28, 'triangle', 0.08, null, i * 0.09);
      });
    },
    playCoin() {
      tone(988, 0.09, 'sine', 0.06);
      tone(1318.5, 0.18, 'sine', 0.06, null, 0.07);
    },
  };
}

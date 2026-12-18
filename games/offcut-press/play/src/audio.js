export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!ctx) {
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function playNoiseBurst(audioCtx, duration, filterFreq, gainVal, delay = 0) {
    try {
      const sampleRate = audioCtx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = audioCtx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.6;

      const gain = audioCtx.createGain();
      const t = audioCtx.currentTime + delay;
      gain.gain.setValueAtTime(gainVal, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(t);
      src.stop(t + duration + 0.01);
    } catch {
      // Ignore audio errors in headless/locked browsers
    }
  }

  function playTone(audioCtx, {
    type = 'triangle',
    startFreq = 440,
    endFreq = 440,
    duration = 0.08,
    gainVal = 0.08,
    delay = 0,
  }) {
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const t = audioCtx.currentTime + delay;

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, t);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + duration);
      }

      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(gainVal, t + Math.min(0.01, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.015);
    } catch {
      // Ignore audio errors
    }
  }

  function playTileClack() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    playTone(audioCtx, {
      type: 'triangle',
      startFreq: 960,
      endFreq: 310,
      duration: 0.045,
      gainVal: 0.07,
    });
    playNoiseBurst(audioCtx, 0.025, 2200, 0.04);
  }

  function playPressStamp() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    playTone(audioCtx, {
      type: 'sine',
      startFreq: 150,
      endFreq: 46,
      duration: 0.16,
      gainVal: 0.16,
    });
    playNoiseBurst(audioCtx, 0.07, 900, 0.09, 0.01);
    playTone(audioCtx, {
      type: 'triangle',
      startFreq: 520,
      endFreq: 260,
      duration: 0.09,
      gainVal: 0.045,
      delay: 0.03,
    });
  }

  function playScrapDrop(count = 1) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const n = Math.min(2, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const delay = 0.08 + i * 0.07;
      playTone(audioCtx, {
        type: 'sine',
        startFreq: 1280 - i * 160,
        endFreq: 860 - i * 90,
        duration: 0.075,
        gainVal: 0.055,
        delay,
      });
      playTone(audioCtx, {
        type: 'triangle',
        startFreq: 1940 - i * 190,
        endFreq: 1520,
        duration: 0.05,
        gainVal: 0.025,
        delay: delay + 0.01,
      });
    }
  }

  function playBindChord(isZeroWaste = false) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const notes = isZeroWaste
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      playTone(audioCtx, {
        type: 'triangle',
        startFreq: freq,
        endFreq: freq,
        duration: isZeroWaste ? 0.34 : 0.24,
        gainVal: 0.065,
        delay: idx * 0.045,
      });
    });
    if (isZeroWaste) {
      playTone(audioCtx, {
        type: 'sine',
        startFreq: 1318.5,
        endFreq: 1567.98,
        duration: 0.28,
        gainVal: 0.04,
        delay: 0.16,
      });
    }
  }

  function playInvalid() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    playTone(audioCtx, {
      type: 'sawtooth',
      startFreq: 165,
      endFreq: 120,
      duration: 0.08,
      gainVal: 0.045,
    });
    playTone(audioCtx, {
      type: 'sawtooth',
      startFreq: 135,
      endFreq: 98,
      duration: 0.09,
      gainVal: 0.04,
      delay: 0.075,
    });
  }

  function playComplete(isJammed = false) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const seq = isJammed
      ? [293.66, 261.63, 220.0, 174.61]
      : [392.0, 493.88, 587.33, 783.99];
    seq.forEach((freq, idx) => {
      playTone(audioCtx, {
        type: isJammed ? 'sawtooth' : 'triangle',
        startFreq: freq,
        endFreq: freq,
        duration: idx === seq.length - 1 ? 0.42 : 0.16,
        gainVal: isJammed ? 0.045 : 0.075,
        delay: idx * 0.085,
      });
    });
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = Boolean(val);
    return muted;
  }

  return {
    playTileClack,
    playPressStamp,
    playScrapDrop,
    playBindChord,
    playInvalid,
    playComplete,
    toggleMute,
    isMuted,
    setMuted,
  };
}

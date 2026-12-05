// Synthesised sound for Emberlight: no audio files, everything is built
// with the Web Audio API. Every method is a guarded no-op when audio is
// unavailable or muted, and nothing plays until the first user gesture
// unlocks the context (browsers require that).

export function createAudio() {
  let ctx = null;
  let master = null;
  let rainNodes = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** Call from any user gesture: creates/resumes the context. */
  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    return !!c;
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 0.5;
  }

  function isMuted() {
    return muted;
  }

  /** A short oscillator blip with an exponential decay. */
  function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
    const c = ensure();
    if (!c || muted || !master) return;
    try {
      const t0 = c.currentTime + when;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      /* audio is best-effort */
    }
  }

  /** A filtered noise burst (for thunder, rain patter, the fire's crackle). */
  function noise(dur, vol, filterFreq, type = 'lowpass', when = 0) {
    const c = ensure();
    if (!c || muted || !master) return;
    try {
      const t0 = c.currentTime + when;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.value = filterFreq;
      const g = c.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t0);
      src.stop(t0 + dur);
    } catch {
      /* audio is best-effort */
    }
  }

  /** A looping rain bed: brown-ish noise through a lowpass, very quiet. */
  function startRain() {
    const c = ensure();
    if (!c || !master || rainNodes) return;
    try {
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        data[i] = last * 3.2;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      const g = c.createGain();
      g.gain.value = muted ? 0 : 0.05;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start();
      rainNodes = { src, g };
    } catch {
      rainNodes = null;
    }
  }

  function setRainMuted(m) {
    if (rainNodes) rainNodes.g.gain.value = m ? 0 : 0.05;
  }

  // ---- the game's sound vocabulary ----
  const sfx = {
    unlock,
    setMuted(m) {
      setMuted(m);
      setRainMuted(m);
    },
    isMuted,
    startRain,
    click() {
      tone(660, 0.07, 'triangle', 0.1);
    },
    hover() {
      tone(880, 0.04, 'sine', 0.04);
    },
    pickup() {
      tone(523, 0.1, 'sine', 0.14);
      tone(784, 0.14, 'sine', 0.14, 0.08);
    },
    error() {
      tone(180, 0.16, 'square', 0.07, 0, 120);
    },
    door() {
      noise(0.35, 0.12, 500);
      tone(140, 0.25, 'triangle', 0.08, 0, 90);
    },
    pour() {
      noise(0.7, 0.1, 1400, 'bandpass');
    },
    spark() {
      noise(0.12, 0.2, 5200, 'highpass');
      tone(1900, 0.08, 'square', 0.05);
    },
    ignite() {
      noise(0.5, 0.14, 900);
      tone(392, 0.3, 'sine', 0.12, 0.05, 523);
    },
    crank() {
      tone(220, 0.1, 'square', 0.06);
      tone(220, 0.1, 'square', 0.06, 0.14);
      tone(330, 0.16, 'square', 0.06, 0.28);
    },
    thunder() {
      noise(1.8, 0.22, 160);
    },
    meow() {
      tone(620, 0.16, 'sine', 0.1, 0, 880);
      tone(880, 0.14, 'sine', 0.08, 0.14, 620);
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.13, i * 0.13));
      tone(1319, 0.6, 'sine', 0.1, 0.55);
    },
  };

  return sfx;
}

// All sound is synthesised with Web Audio — no audio files. Everything
// is a guarded no-op when audio is unavailable or muted, so the game never
// throws for want of a speaker. Sound starts on the first gesture.

export function createAudio() {
  let context = null;
  let master = null;
  let rainGain = null;
  let rainStarted = false;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** A short oscillator note, optionally sliding to another frequency. */
  function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
    if (!ensure() || muted) return;
    try {
      const t0 = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // A note that cannot play is simply skipped.
    }
  }

  /** Filtered noise: a burst for weather and effects. */
  function noise(dur, vol = 0.2, filterFreq = 1200, type = 'lowpass', when = 0) {
    if (!ensure() || muted) return;
    try {
      const t0 = context.currentTime + when;
      const length = Math.max(1, Math.floor(context.sampleRate * dur));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = filterFreq;
      const gain = context.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(t0);
      source.stop(t0 + dur);
    } catch {
      // See tone().
    }
  }

  /** The rain bed: a 2 s looped noise buffer through a lowpass, very quiet. */
  function startRain() {
    if (!ensure() || rainStarted) return;
    rainStarted = true;
    try {
      const length = context.sampleRate * 2;
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      rainGain = context.createGain();
      rainGain.gain.value = muted ? 0 : 0.035;
      source.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(master);
      source.start();
    } catch {
      // Rain that cannot play is simply absent.
    }
  }

  return {
    /** Call on the first user gesture; also (re)starts the rain bed. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
      startRain();
    },
    setMuted(value) {
      muted = !!value;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (rainGain) rainGain.gain.value = muted ? 0 : 0.035;
    },
    isMuted() {
      return muted;
    },
    startRain,
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    hover() {
      // Silent by design; the hover cue is visual (the marker + label).
    },
    pickup() {
      tone(523.25, 0.12, 'sine', 0.18);
      tone(783.99, 0.18, 'sine', 0.18, 0.09);
    },
    error() {
      tone(140, 0.18, 'square', 0.12, 0, 90);
    },
    door() {
      tone(180, 0.5, 'sawtooth', 0.06, 0, 320);
      noise(0.4, 0.05, 500);
    },
    pour() {
      noise(0.9, 0.12, 700);
      tone(300, 0.8, 'sine', 0.05, 0, 180);
    },
    spark() {
      noise(0.12, 0.2, 4000, 'highpass');
      tone(1200, 0.08, 'square', 0.06, 0, 500);
    },
    ignite() {
      noise(0.7, 0.14, 900);
      tone(220, 0.6, 'sine', 0.12, 0.05, 440);
    },
    crank() {
      for (let i = 0; i < 5; i += 1) tone(240 + i * 40, 0.06, 'square', 0.08, i * 0.12);
      noise(0.5, 0.05, 600, 'lowpass', 0.1);
    },
    thunder() {
      noise(1.6, 0.22, 220);
      tone(55, 1.4, 'sine', 0.14, 0, 38);
    },
    meow() {
      tone(620, 0.16, 'sine', 0.14, 0, 880);
      tone(540, 0.22, 'sine', 0.12, 0.18, 760);
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => tone(freq, 0.35, 'triangle', 0.16, i * 0.14));
      tone(1318.5, 0.6, 'triangle', 0.14, 0.6);
    },
  };
}

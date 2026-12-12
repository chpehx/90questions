/**
 * Pro Sound Design & Dynamic Escalating Suspense Score Engine (Web Audio API, zero external assets).
 * Adapts to historical biome + scene progress (tension 0..1) so suspense visibly & audibly builds.
 */
window.MemeSFX = (function () {
  let ctx = null;
  let muted = false;
  let musicEnabled = true;
  let sfxVolume = 0.56;

  let musicGain = null;
  let padFilter = null;
  let musicOscs = [];
  let musicLoopTimer = null;
  let currentMood = 'steppe';
  let tensionLevel = 0.2;
  let stepCounter = 0;

  const SCALES = {
    steppe: {
      bass: [73.42, 73.42, 55.0, 65.41],
      arp: [146.83, 174.61, 220.0, 261.63, 293.66, 220.0, 196.0, 174.61],
      drone: [73.42, 110.0, 146.83],
      wave: 'triangle',
    },
    kurgan: {
      bass: [65.41, 61.74, 58.27, 55.0],
      arp: [146.83, 155.56, 185.0, 220.0, 233.08, 220.0, 185.0, 155.56],
      drone: [73.42, 110.0, 155.56],
      wave: 'sawtooth',
    },
    soviet: {
      bass: [65.41, 65.41, 58.27, 51.91],
      arp: [130.81, 155.56, 196.0, 207.65, 196.0, 155.56, 146.83, 123.47],
      drone: [65.41, 98.0, 130.81],
      wave: 'sawtooth',
    },
    parliament: {
      bass: [73.42, 65.41, 82.41, 55.0],
      arp: [146.83, 196.0, 220.0, 293.66, 261.63, 220.0, 196.0, 164.81],
      drone: [73.42, 110.0, 146.83],
      wave: 'triangle',
    },
  };

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    const c = ensureCtx();
    if (c && musicEnabled && musicOscs.length === 0) {
      startMusic(currentMood);
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
  }

  function setMusicEnabled(val) {
    musicEnabled = Boolean(val);
    if (!musicEnabled) {
      stopMusic();
    } else if (ctx) {
      startMusic(currentMood);
    }
  }

  function setTension(val) {
    tensionLevel = Math.max(0.05, Math.min(1.0, val || 0.15));
    if (ctx && musicGain && padFilter && musicEnabled) {
      const now = ctx.currentTime;
      const targetVol = 0.052 + tensionLevel * 0.058;
      const targetCut = 190 + tensionLevel * 760;
      musicGain.gain.setTargetAtTime(targetVol, now, 0.25);
      padFilter.frequency.setTargetAtTime(targetCut, now, 0.25);
    }
  }

  function stopMusic() {
    if (musicLoopTimer) {
      clearTimeout(musicLoopTimer);
      musicLoopTimer = null;
    }
    musicOscs.forEach((n) => {
      try { n.stop(); } catch {}
    });
    musicOscs = [];
    padFilter = null;
    if (musicGain && ctx) {
      try { musicGain.disconnect(); } catch {}
      musicGain = null;
    }
  }

  function playMusicStep() {
    if (!ctx || !musicGain || !musicEnabled) return;
    const sc = SCALES[currentMood] || SCALES.steppe;
    const now = ctx.currentTime;
    const idx = stepCounter;
    stepCounter += 1;

    // 1. Rhythmic Pluck / Strings Ostinato (every step)
    const note = sc.arp[idx % sc.arp.length];
    const playHighOctave = tensionLevel > 0.58 && idx % 2 === 1;
    const pOsc = ctx.createOscillator();
    const pFilt = ctx.createBiquadFilter();
    const pGain = ctx.createGain();
    pOsc.type = sc.wave;
    pOsc.frequency.setValueAtTime(playHighOctave ? note * 2 : note, now);
    pFilt.type = 'lowpass';
    pFilt.frequency.setValueAtTime(320 + tensionLevel * 1250, now);
    pFilt.frequency.exponentialRampToValueAtTime(180 + tensionLevel * 240, now + 0.22);

    const pluckLevel = 0.16 + tensionLevel * 0.16;
    pGain.gain.setValueAtTime(0.001, now);
    pGain.gain.linearRampToValueAtTime(pluckLevel, now + 0.015);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    pOsc.connect(pFilt);
    pFilt.connect(pGain);
    pGain.connect(musicGain);
    pOsc.start(now);
    pOsc.stop(now + 0.26);

    // 2. Deep War Drum / Pulse on bar beats (accelerates tension feel)
    const beatMod = tensionLevel > 0.65 ? 2 : 4;
    if (idx % beatMod === 0) {
      const kOsc = ctx.createOscillator();
      const kGain = ctx.createGain();
      const bNote = sc.bass[Math.floor(idx / 4) % sc.bass.length];
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(bNote * 1.45, now);
      kOsc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      kGain.gain.setValueAtTime(0.28 + tensionLevel * 0.22, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      kOsc.connect(kGain);
      kGain.connect(musicGain);
      kOsc.start(now);
      kOsc.stop(now + 0.3);
    }

    // 3. Ticking Suspense Percussion (fades in as tension >= 0.38)
    if (tensionLevel >= 0.38) {
      const tOsc = ctx.createOscillator();
      const tFilt = ctx.createBiquadFilter();
      const tGain = ctx.createGain();
      tOsc.type = 'square';
      tOsc.frequency.setValueAtTime(idx % 2 === 0 ? 1850 : 2400, now);
      tFilt.type = 'highpass';
      tFilt.frequency.setValueAtTime(1400, now);
      const tickAmp = (tensionLevel - 0.3) * 0.09;
      tGain.gain.setValueAtTime(tickAmp, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      tOsc.connect(tFilt);
      tFilt.connect(tGain);
      tGain.connect(musicGain);
      tOsc.start(now);
      tOsc.stop(now + 0.04);
    }

    // Tempo gently tightens as suspense climbs (320ms -> 205ms)
    const stepMs = Math.round(320 - tensionLevel * 115);
    musicLoopTimer = setTimeout(playMusicStep, stepMs);
  }

  function startMusic(mood) {
    currentMood = SCALES[mood] ? mood : 'steppe';
    if (!musicEnabled) return;
    const c = ensureCtx();
    if (!c) return;
    stopMusic();

    const sc = SCALES[currentMood];
    musicGain = c.createGain();
    musicGain.gain.setValueAtTime(0.055 + tensionLevel * 0.05, c.currentTime);
    musicGain.connect(c.destination);

    padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(220 + tensionLevel * 600, c.currentTime);
    padFilter.connect(musicGain);

    // Rich warm atmospheric bed
    sc.drone.forEach((f, i) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, c.currentTime);
      osc.detune.setValueAtTime(i === 1 ? 6 : i === 2 ? -6 : 0, c.currentTime);
      g.gain.setValueAtTime(i === 0 ? 0.24 : 0.16, c.currentTime);
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
      musicOscs.push(osc);
    });

    stepCounter = 0;
    playMusicStep();
  }

  function setMood(biome) {
    const mood =
      biome === 'city_soviet' || biome === 'gulag' || biome === 'imperial'
        ? 'soviet'
        : biome === 'kurgan' || biome === 'desert' || biome === 'cave' || biome === 'city_ancient'
        ? 'kurgan'
        : biome === 'parliament'
        ? 'parliament'
        : 'steppe';
    if (mood !== currentMood && musicEnabled && ctx) {
      startMusic(mood);
    } else {
      currentMood = mood;
    }
  }

  function vineBoom() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const sub = c.createOscillator();
    const gain = c.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.65);

    sub.type = 'triangle';
    sub.frequency.setValueAtTime(62, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.7);

    gain.gain.setValueAtTime(0.95 * sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    const shaper = c.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 3.4);
    }
    shaper.curve = curve;

    osc.connect(shaper);
    sub.connect(shaper);
    shaper.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.0);
    sub.stop(now + 1.0);
  }

  function suspenseRiser(durSec = 1.3) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const osc2 = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + durSec);
    osc2.frequency.setValueAtTime(82.4, now);
    osc2.frequency.exponentialRampToValueAtTime(164.8, now + durSec);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(150, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + durSec);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32 * sfxVolume, now + durSec * 0.9);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec + 0.05);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + durSec + 0.08);
    osc2.stop(now + durSec + 0.08);

    [0.14, 0.34, 0.72, 0.92].forEach((offset, idx) => {
      if (offset >= durSec) return;
      const hb = c.createOscillator();
      const hg = c.createGain();
      hb.type = 'sine';
      hb.frequency.setValueAtTime(idx % 2 === 0 ? 78 : 58, now + offset);
      hb.frequency.exponentialRampToValueAtTime(28, now + offset + 0.12);
      hg.gain.setValueAtTime(0.45 * sfxVolume, now + offset);
      hg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      hb.connect(hg);
      hg.connect(c.destination);
      hb.start(now + offset);
      hb.stop(now + offset + 0.15);
    });
  }

  function oof() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const osc2 = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(155, now + 0.22);
    osc2.frequency.setValueAtTime(170, now);
    osc2.frequency.exponentialRampToValueAtTime(82, now + 0.22);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.65 * sfxVolume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.28);
    osc2.stop(now + 0.28);
  }

  function stamp() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    g.gain.setValueAtTime(0.62 * sfxVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function mapPing() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.32 * sfxVolume, now + i * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.38);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.4);
    });
  }

  function swordClash() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [1420, 2140, 2890].forEach((f) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.25);
      g.gain.setValueAtTime(0.18 * sfxVolume, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  function pop() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.08);
    g.gain.setValueAtTime(0.45 * sfxVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function ding() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [1046.5, 1318.5, 1568.0].forEach((freq, i) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      g.gain.setValueAtTime(0.001, now + i * 0.045);
      g.gain.linearRampToValueAtTime(0.28 * sfxVolume, now + i * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.55);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.58);
    });
  }

  function bonk() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(0.75 * sfxVolume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function whoosh() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const bufferSize = Math.floor(c.sampleRate * 0.22);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.18);
    filter.Q.setValueAtTime(1.5, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.28 * sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    noise.start(now);
  }

  function tick() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
    gain.gain.setValueAtTime(0.24 * sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  function fanfare() {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.26 * sfxVolume, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.42);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.45);
    });
  }

  function play(type) {
    switch (type) {
      case 'boom':
        vineBoom();
        break;
      case 'riser':
        suspenseRiser(1.3);
        break;
      case 'oof':
        oof();
        break;
      case 'stamp':
        stamp();
        break;
      case 'ping':
        mapPing();
        break;
      case 'clash':
        swordClash();
        break;
      case 'pop':
        pop();
        break;
      case 'ding':
        ding();
        break;
      case 'bonk':
        bonk();
        break;
      case 'whoosh':
        whoosh();
        break;
      case 'tick':
        tick();
        break;
      case 'fanfare':
        fanfare();
        break;
      default:
        break;
    }
  }

  return { unlock, setMuted, setMusicEnabled, setMood, setTension, stopMusic, play, suspenseRiser, tick, fanfare };
})();

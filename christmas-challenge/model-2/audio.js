/* ══════════════════════════════════════════════════════════
   audio.js — everything you hear is generated live.
   Music box carol · sleigh bells · warm pad · bass · wind ·
   convolution reverb (synthesised impulse) · interaction chimes.
   ══════════════════════════════════════════════════════════ */

window.XMAS = (function () {
  'use strict';

  const BPM  = 112;
  const SPB  = 60 / BPM;          // seconds per beat
  const BAR  = SPB * 4;           // seconds per bar
  const AHEAD = 0.14;             // scheduler horizon (s)
  const TICK  = 25;               // scheduler interval (ms)
  const LOOP_BARS = 28;           // bars in one full pass

  let ctx = null, master = null, comp = null;
  let musicGain = null, windGain = null;
  let revIn = null, conv = null;
  let noiseBuf = null, windSrc = null;
  let timer = null, nextBeatTime = 0, beat = 0;
  let started = false, musicOn = true;
  let lyricQueue = [], lyricTimer = [];

  /* ── theory ─────────────────────────────────────────── */
  const f = m => 440 * Math.pow(2, (m - 69) / 12);

  const CHORDS = {
    C:   [48, 52, 55],
    Am:  [45, 48, 52],
    F:   [41, 45, 48],
    G7:  [43, 47, 50],
  };
  const ARP = {
    C:  [60, 67, 72, 76, 72, 76, 72, 67],
    Am: [57, 64, 69, 72, 69, 72, 69, 64],
    F:  [53, 60, 65, 69, 65, 69, 65, 60],
    G7: [55, 62, 67, 71, 67, 71, 67, 62],
  };
  const BASS = { C: 36, Am: 33, F: 29, G7: 31 };

  // Jingle Bells chorus, one entry per bar: [midi, startBeat, durBeats]
  const CHORUS = [
    [[64, 0, 1], [64, 1, 1], [64, 2, 2]],
    [[64, 0, 1], [64, 1, 1], [64, 2, 2]],
    [[64, 0, 1], [67, 1, 1], [72, 2, 1], [74, 3, 1]],
    [[64, 0, 4]],
    [[65, 0, 1], [65, 1, 1], [65, 2, 1], [65, 3, 1]],
    [[65, 0, 1], [64, 1, 1], [64, 2, 1], [64, 3, 1]],
    [[64, 0, 1], [62, 1, 1], [62, 2, 1], [64, 3, 1]],
    [[62, 0, 2], [67, 2, 2]],
  ];
  const CHORUS_CHORDS = ['C', 'C', ['C', 'G7'], 'C', 'F', ['F', 'C'], ['C', 'G7'], 'G7'];
  // diatonic third below, for the harmony line in the second chorus
  const THIRD = { 64: 60, 67: 64, 72: 69, 74: 71, 65: 62, 62: 59 };

  /* ── the 28-bar map ─────────────────────────────────── */
  const BARS = [];
  ['C', 'Am', 'F', 'G7'].forEach(c => BARS.push({ c, m: null, tag: 'intro' }));
  CHORUS.forEach((m, i) => BARS.push({ c: CHORUS_CHORDS[i], m, tag: 'chorus' }));
  [['F'], ['Am'], ['F'], ['G7']].forEach(c => BARS.push({ c: c[0], m: null, tag: 'inter' }));
  CHORUS.forEach((m, i) => BARS.push({ c: CHORUS_CHORDS[i], m, tag: 'chorus2' }));
  [['C'], ['Am'], ['F'], ['G7']].forEach(c => BARS.push({ c: c[0], m: null, tag: 'tag' }));

  const LYRICS = [
    { bar: 4,  text: 'Jingle bells, jingle bells' },
    { bar: 6,  text: 'jingle all the way' },
    { bar: 8,  text: 'Oh what fun it is to ride' },
    { bar: 10, text: 'In a one-horse open sleigh — hey!' },
    { bar: 16, text: 'Jingle bells, jingle bells' },
    { bar: 18, text: 'jingle all the way' },
    { bar: 20, text: 'Oh what fun it is to ride' },
    { bar: 22, text: 'In a one-horse open sleigh — hey!' },
  ];
  const lyricByBar = {};
  LYRICS.forEach(l => { lyricByBar[l.bar] = l.text; });

  const half = c => Array.isArray(c) ? c : [c, c];

  /* ── buffers ────────────────────────────────────────── */
  function makeNoise(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return b;
  }

  function makeImpulse(seconds, decay) {
    const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    const b = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < rate * 0.004 ? i / (rate * 0.004) : 1);
      }
    }
    return b;
  }

  /* ── voices ─────────────────────────────────────────── */
  function musicBox(midi, t, dur, vel, dest) {
    const freq = f(midi);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 7000;

    const o1 = ctx.createOscillator(); o1.type = 'sine';     o1.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
    const o3 = ctx.createOscillator(); o3.type = 'sine';     o3.frequency.value = freq * 3.01;

    const g2 = ctx.createGain(); g2.gain.value = 0.34;
    const g3 = ctx.createGain(); g3.gain.value = 0.13;

    o1.connect(g); o2.connect(g2).connect(g); o3.connect(g3).connect(g);
    g.connect(lp).connect(dest);

    const peak = vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.35, dur));

    [o1, o2, o3].forEach(o => { o.start(t); o.stop(t + Math.max(0.4, dur) + 0.05); });
  }

  function bass(midi, t, dur, dest) {
    const freq = f(midi);
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = freq / 2;
    const sg = ctx.createGain(); sg.gain.value = 0.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = ctx.createGain();

    o.connect(lp); sub.connect(sg).connect(lp);
    lp.connect(g).connect(dest);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    o.start(t); sub.start(t);
    o.stop(t + dur + 0.05); sub.stop(t + dur + 0.05);
  }

  function pad(midis, t, dur, dest) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
    const g = ctx.createGain();
    lp.connect(g).connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.45);
    g.gain.setValueAtTime(0.14, t + Math.max(0.5, dur - 0.7));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);

    midis.forEach((m, i) => {
      [-4, 4].forEach(cents => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'triangle' : 'sine';
        o.frequency.value = f(m);
        o.detune.value = cents;
        const og = ctx.createGain(); og.gain.value = i === 0 ? 0.5 : 0.34;
        o.connect(og).connect(lp);
        o.start(t); o.stop(t + dur + 0.1);
      });
    });
  }

  function sleigh(t, vel) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = 1 + Math.random() * 0.2;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 5200 + Math.random() * 1600; bp.Q.value = 3.5;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
    const g = ctx.createGain();
    src.connect(bp).connect(hp).connect(g).connect(musicGain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    src.start(t, Math.random() * 1.5, 0.4);
    src.stop(t + 0.4);
  }

  /* ── interaction sounds ─────────────────────────────── */
  function ding(midi, when, vel, dur) {
    if (!ctx) return;
    const t = (when || ctx.currentTime);
    musicBox(midi, t, dur || 1.6, vel || 0.3, musicGain);
  }

  function sparkleChime() {
    if (!ctx) return;
    const scale = [76, 79, 81, 84, 86, 88];
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const m = scale[Math.floor(Math.random() * scale.length)];
      musicBox(m, ctx.currentTime + i * 0.055, 1.4, 0.2, musicGain);
    }
  }

  function treeBell() {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBox(84, t, 2.6, 0.34, musicGain);
    musicBox(91, t + 0.07, 2.4, 0.24, musicGain);
    musicBox(79, t + 0.15, 2.8, 0.2, musicGain);
    sleigh(t, 0.16); sleigh(t + 0.13, 0.1);
  }

  function giftPop() {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBox(72, t, 1.1, 0.26, musicGain);
    musicBox(77, t + 0.06, 1.2, 0.22, musicGain);
    sleigh(t, 0.14);
  }

  /* ── per-beat scheduling ─────────────────────────────── */
  function scheduleBeat(b, time) {
    const barIdx = Math.floor(b / 4) % LOOP_BARS;
    const bib    = b % 4;
    const bar    = BARS[barIdx];
    const absBar = Math.floor(b / 4);

    if (bib === 0) {
      const [c1, c2] = half(bar.c);
      if (c1 === c2) pad(CHORDS[c1], time, BAR * 0.98, musicGain);
      else { pad(CHORDS[c1], time, SPB * 2, musicGain); pad(CHORDS[c2], time + SPB * 2, SPB * 2, musicGain); }

      // lyric line for this bar (loop-relative)
      const localText = lyricByBar[barIdx];
      if (localText) lyricQueue.push({ t: time, text: localText, dur: BAR * 2 });
    }

    // bass on beats 1 and 3
    if (bib === 0 || bib === 2) {
      const c1 = half(bar.c)[0];
      bass(BASS[c1], time, SPB * 1.7, musicGain);
      if (bib === 2) {
        const c2 = half(bar.c)[1];
        if (c2 !== c1) bass(BASS[c2], time, SPB * 1.7, musicGain);
      }
    }

    // arpeggio — eighth notes, chord may change mid-bar
    const arpChord = bib < 2 ? half(bar.c)[0] : half(bar.c)[1];
    const arp = ARP[arpChord];
    const off = bib * 2;
    musicBox(arp[off],     time,           1.1, 0.14, musicGain);
    musicBox(arp[off + 1], time + SPB / 2, 1.0, 0.11, musicGain);

    // sleigh bells — eighth-note jingle, accented on the beat
    sleigh(time, bib === 0 || bib === 2 ? 0.075 : 0.05);
    sleigh(time + SPB / 2, 0.055);

    // melody
    if (bar.m) {
      const shift = bar.tag === 'chorus2' ? 12 : 0;
      bar.m.forEach(n => {
        if (n[1] !== bib) return;
        const midi = n[0] + shift;
        const dur = n[2] * SPB * 0.94;
        musicBox(midi, time, dur + 0.5, 0.34, musicGain);
        if (bar.tag === 'chorus2' && THIRD[n[0]]) {
          musicBox(THIRD[n[0]], time + 0.012, dur + 0.5, 0.15, musicGain);
        }
      });
    }

    // flourishes at section seams
    if (bar.tag === 'inter' && bib === 0) chimeRun(time, 1);
    if (bar.tag === 'tag' && bib === 0) chimeRun(time, -1);
    if (bar.tag === 'chorus' && bib === 0 && barIdx === 4) chimeRun(time, 1);
    if (bar.tag === 'chorus2' && bib === 0) chimeRun(time, 1);
  }

  function chimeRun(time, dir) {
    const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
    const seq = dir > 0 ? scale.slice(3) : scale.slice(0, 8).reverse();
    seq.forEach((m, i) => {
      musicBox(m, time + i * 0.075, 1.6, 0.16, musicGain);
    });
  }

  function scheduler() {
    if (!ctx) return;
    while (nextBeatTime < ctx.currentTime + AHEAD) {
      scheduleBeat(beat, nextBeatTime);
      nextBeatTime += SPB;
      beat++;
    }
    pumpLyrics();
  }

  function pumpLyrics() {
    if (!ctx || !lyricQueue.length) return;
    const now = ctx.currentTime;
    while (lyricQueue.length && lyricQueue[0].t <= now + 0.05) {
      const item = lyricQueue.shift();
      if (!musicOn) continue;              // muted: no words to sing
      const delay = Math.max(0, (item.t - now) * 1000);
      lyricTimer.push(setTimeout(() => window.dispatchEvent(new CustomEvent('xmas:lyric', { detail: item })), delay));
    }
    if (lyricTimer.length > 40) lyricTimer.splice(0, lyricTimer.length - 40);
  }

  /* ── ambience ───────────────────────────────────────── */
  function startWind() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 460; lp.Q.value = 0.7;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
    const g = ctx.createGain(); g.gain.value = 0.0;

    src.connect(lp).connect(hp).connect(g).connect(windGain);
    src.start();

    // slow gusting: LFO on both cutoff and level
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.055;
    const lfoG = ctx.createGain(); lfoG.gain.value = 240;
    lfo.connect(lfoG).connect(lp.frequency); lfo.start();

    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.037;
    const lfo2G = ctx.createGain(); lfo2G.gain.value = 0.018;
    lfo2.connect(lfo2G).connect(g.gain); lfo2.start();

    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 3);
    windSrc = src;
  }

  /* ── lifecycle ──────────────────────────────────────── */
  let _analyser = null;
  function analyser() {
    if (!ctx) return null;
    if (!_analyser) {
      _analyser = ctx.createAnalyser();
      _analyser.fftSize = 2048;
      master.connect(_analyser);
    }
    return _analyser;
  }

  function start() {
    if (started) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();

    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 5;
    comp.attack.value = 0.006; comp.release.value = 0.28;
    comp.connect(ctx.destination);

    master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.9; musicGain.connect(master);
    windGain = ctx.createGain(); windGain.gain.value = 1; windGain.connect(master);

    conv = ctx.createConvolver(); conv.buffer = makeImpulse(2.8, 3.4);
    revIn = ctx.createGain(); revIn.gain.value = 0.5;
    revIn.connect(conv);
    const revOut = ctx.createGain(); revOut.gain.value = 0.75;
    conv.connect(revOut).connect(master);
    // musical bus → dry + reverb
    const send = ctx.createGain(); send.gain.value = 0.42;
    musicGain.connect(send).connect(revIn);

    noiseBuf = makeNoise(2);
    startWind();

    nextBeatTime = ctx.currentTime + 0.2;
    beat = 0;
    timer = setInterval(scheduler, TICK);
    started = true;
    if (ctx.state === 'suspended') ctx.resume();
  }

  function setMusic(on) {
    musicOn = on;
    if (!ctx) return musicOn;
    const t = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(musicGain.gain.value, t);
    musicGain.gain.linearRampToValueAtTime(on ? 0.9 : 0.0001, t + 0.35);
    return musicOn;
  }

  function suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume()  { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  return {
    start, setMusic, suspend, resume,
    ding, sparkleChime, treeBell, giftPop,
    analyser,
    get running() { return started; },
    get musicOn() { return musicOn; },
    get time() { return ctx ? ctx.currentTime : 0; },
    get context() { return ctx; },
  };
})();

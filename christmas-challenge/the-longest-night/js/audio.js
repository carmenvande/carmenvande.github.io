/* ==========================================================================
   The Longest Night — music & sound
   An original 3/4 lullaby in D major, at 72 bpm, synthesized live with the
   Web Audio API. No samples, no network requests. Exposes
   window.LongestNightAudio.
   ========================================================================== */

(function () {
  "use strict";

  const BPM = 72;
  const BEAT = 60 / BPM;
  const BAR = BEAT * 3; // 2.5 seconds
  const VOLUME = 0.8;

  const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function freq(note) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
    if (!m) throw new Error("Bad note: " + note);
    let semi = SEMITONE[m[1]];
    if (m[2] === "#") semi += 1;
    if (m[2] === "b") semi -= 1;
    const midi = (parseInt(m[3], 10) + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* ---- Harmony ---------------------------------------------------------- */

  const CHORDS = {
    D: {
      bass: "D2",
      pad: ["D3", "F#3", "A3", "D4"],
      arp: ["D3", "A3", "D4", "F#4", "A4", "F#4"],
      cello: "F#3",
    },
    A: {
      bass: "C#2",
      pad: ["C#3", "E3", "A3", "E4"],
      arp: ["C#3", "A3", "C#4", "E4", "A4", "E4"],
      cello: "E3",
    },
    Bm: {
      bass: "B1",
      pad: ["B2", "F#3", "B3", "D4"],
      arp: ["B2", "F#3", "B3", "D4", "F#4", "D4"],
      cello: "D3",
    },
    G: {
      bass: "G2",
      pad: ["G2", "D3", "G3", "B3"],
      arp: ["G2", "D3", "G3", "B3", "D4", "B3"],
      cello: "D3",
    },
    "D/F#": {
      bass: "F#2",
      pad: ["F#2", "D3", "A3", "D4"],
      arp: ["F#2", "D3", "A3", "D4", "F#4", "D4"],
      cello: "A3",
    },
    Em: {
      bass: "E2",
      pad: ["E2", "B2", "G3", "D4"],
      arp: ["E3", "B3", "E4", "G4", "B4", "G4"],
      cello: "G3",
    },
    A7: {
      bass: "A2",
      pad: ["A2", "E3", "G3", "C#4"],
      arp: ["A2", "E3", "A3", "C#4", "E4", "C#4"],
      cello: "E3",
    },
  };

  // One chord per bar (2.5s). 0–3 intro, 4–11 Phrase A, 12–19 Phrase B,
  // 20–22 build, 23–30 Phrase C (star ignites at bar 23 = 57.5s),
  // 31–36 Phrase D, 37 final D, 38–49 coda.
  const BAR_CHORDS = (function () {
    const cycle = ["D", "A", "Bm", "G", "D/F#", "G", "Em", "A"];
    const bars = [];
    bars[0] = "D";
    bars[1] = "A";
    bars[2] = "Bm";
    bars[3] = "G";
    for (let b = 4; b <= 19; b++) bars[b] = cycle[(b - 4) % 8];
    bars[20] = "D/F#";
    bars[21] = "G";
    bars[22] = "A7";
    for (let b = 23; b <= 30; b++) bars[b] = cycle[(b - 23) % 8];
    bars[31] = "D";
    bars[32] = "A";
    bars[33] = "Bm";
    bars[34] = "G";
    bars[35] = "D/F#";
    bars[36] = "A7";
    bars[37] = "D";
    const coda = ["D", "A", "Bm", "G", "D/F#", "G", "Em", "A", "D", "G", "D", "D"];
    coda.forEach((c, i) => (bars[38 + i] = c));
    return bars;
  })();

  // Each phrase is 3/4 bars of [beat, duration in beats, note].
  const PHRASE_A = [
    [[0, 1.5, "F#4"], [1.5, 0.5, "A4"], [2, 1, "D5"]],
    [[0, 1.5, "C#5"], [1.5, 0.5, "E5"], [2, 1, "C#5"]],
    [[0, 2, "D5"], [2, 1, "B4"]],
    [[0, 1.5, "A4"], [1.5, 0.5, "B4"], [2, 1, "D5"]],
    [[0, 2, "F#5"], [2, 1, "E5"]],
    [[0, 1.5, "D5"], [1.5, 0.5, "B4"], [2, 1, "G4"]],
    [[0, 1, "A4"], [1, 1, "B4"], [2, 1, "D5"]],
    [[0, 2, "E5"], [2, 1, "C#5"]],
  ];

  const PHRASE_B = [
    [[0, 2, "D5"], [2, 1, "A4"]],
    [[0, 1.5, "E5"], [1.5, 0.5, "C#5"], [2, 1, "E5"]],
    [[0, 2, "F#5"], [2, 1, "D5"]],
    [[0, 1, "B4"], [1, 1, "D5"], [2, 1, "G5"]],
    [[0, 1.5, "F#5"], [1.5, 0.5, "E5"], [2, 1, "D5"]],
    [[0, 1.5, "B4"], [1.5, 0.5, "D5"], [2, 1, "G5"]],
    [[0, 1.5, "F#5"], [1.5, 0.5, "E5"], [2, 1, "D5"]],
    [[0, 2, "E5"], [2, 1, "C#5"]],
  ];

  const PHRASE_BUILD = [
    [[0, 1, "A4"], [1, 1, "D5"], [2, 1, "F#5"]],
    [[0, 1, "G5"], [1, 1, "F#5"], [2, 1, "D5"]],
    [[0, 1, "E5"], [1, 0.5, "F#5"], [1.5, 0.5, "A5"], [2, 1, "C#6"]],
  ];

  const PHRASE_C = [
    [[0, 1, "A4"], [1, 1, "D5"], [2, 1, "F#5"]],
    [[0, 2, "E5"], [2, 1, "C#5"]],
    [[0, 1, "D5"], [1, 1, "F#5"], [2, 1, "B5"]],
    [[0, 1.5, "A5"], [1.5, 0.5, "G5"], [2, 1, "D5"]],
    [[0, 2, "F#5"], [2, 1, "A5"]],
    [[0, 1.5, "G5"], [1.5, 0.5, "F#5"], [2, 1, "D5"]],
    [[0, 1, "E5"], [1, 1, "G5"], [2, 1, "B5"]],
    [[0, 1.5, "A5"], [1.5, 0.5, "G5"], [2, 1, "E5"]],
  ];

  const PHRASE_D = [
    [[0, 1, "A4"], [1, 1, "D5"], [2, 1, "F#5"]],
    [[0, 2, "E5"], [2, 1, "C#5"]],
    [[0, 1.5, "D5"], [1.5, 0.5, "B4"], [2, 1, "A4"]],
    [[0, 1, "B4"], [1, 1, "D5"], [2, 1, "G5"]],
    [[0, 2, "F#5"], [2, 1, "E5"]],
    [[0, 1, "D5"], [1, 1, "E5"], [2, 1, "C#5"]],
  ];

  const WINDOW_CHIMES = [
    "D5", "A5", "F#5", "B5", "E5", "A5", "D6", "F#5",
    "B5", "E6", "A5", "D6", "F#6", "A6", "D6", "F#6",
  ];

  const TREE_CHIMES = [
    "D5", "F#5", "A5", "D6", "E6", "A5", "B5", "F#6",
    "D6", "A6", "E6", "B6", "F#6", "D7", "A6", "D7", "F#6",
  ];

  const GLISS = ["D5", "E5", "F#5", "A5", "B5", "D6", "E6", "F#6", "A6", "B6", "D7"];

  const CODA_MELODY = [
    [38, 1.5, "F#5"], [39, 0.5, "A5"], [39, 2, "B5"], [40, 1, "A5"],
    [41, 0, "G5"], [41, 2, "D5"], [42, 1.5, "F#5"], [43, 0.5, "B5"],
    [44, 0, "G5"], [44, 2, "E5"], [45, 1, "D5"], [46, 0, "A5"],
    [46, 1.5, "F#6"], [47, 0, "D6"],
  ];

  /* ---- Engine ----------------------------------------------------------- */

  class AudioEngine {
    constructor(options) {
      options = options || {};
      this._providedContext = options.context || null;
      this.ctx = null;
      this.master = null;
      this.buses = {};
      this.muted = false;
      this.ready = false;
      this.started = false;
      this.scoreStart = 0;
      this.noiseBuffer = null;
      this.pianoWave = null;
      this.lanternNotes = ["D5", "E5", "F#5", "A5", "B5", "D6", "F#6", "A6"];
    }

    async init() {
      if (this.ctx) return this.ctx;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor && !this._providedContext) throw new Error("Web Audio is not supported");
      this.ctx = this._providedContext || new Ctor({ latencyHint: "interactive" });
      this._buildGraph();
      this.ready = true;
      return this.ctx;
    }

    _buildGraph() {
      const ctx = this.ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0.0001 : VOLUME;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 22;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.008;
      comp.release.value = 0.34;
      this.master.connect(comp);
      comp.connect(ctx.destination);

      // A light, fully synthesized room: parallel damped comb filters into
      // series allpasses, one bank per ear. (A convolution reverb with a long
      // impulse is lovely, but its real-time CPU cost eventually starved the
      // audio thread in testing; this network keeps the same long, soft tail
      // at a fraction of the cost.)
      const reverb = ctx.createGain();
      reverb.gain.value = 0.34;
      this.reverb = reverb;
      this._buildReverb(ctx, reverb);

      this._makeBus("pad", { hp: 55, lp: 1050, dry: 0.85, wet: 0.44 });
      this._makeBus("piano", { hp: 62, lp: 3600, dry: 0.95, wet: 0.3 });
      this._makeBus("bells", { hp: 240, lp: 9500, dry: 0.82, wet: 0.52 });
      this._makeBus("cello", { hp: 60, lp: 980, dry: 0.9, wet: 0.4 });
      this._makeBus("bass", { hp: 30, lp: 260, dry: 1, wet: 0.04 });
      this._makeBus("sleigh", { hp: 2600, lp: 10500, dry: 0.72, wet: 0.4 });
      this._makeBus("fx", { hp: 24, lp: 9000, dry: 0.95, wet: 0.42 });
      this._makeBus("sfx", { hp: 200, lp: 10000, dry: 0.88, wet: 0.62 });

      this.noiseBuffer = this._makeNoise(3.0);

      // A soft, electric-piano-like periodic wave.
      const real = new Float32Array(10);
      const imag = new Float32Array([0, 1, 0.42, 0.2, 0.12, 0.07, 0.045, 0.025, 0.015, 0.008]);
      this.pianoWave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    _makeBus(name, opts) {
      const ctx = this.ctx;
      const input = ctx.createGain();
      input.gain.value = 1;
      let node = input;
      if (opts.hp) {
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = opts.hp;
        hp.Q.value = 0.5;
        node.connect(hp);
        node = hp;
      }
      if (opts.lp) {
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = opts.lp;
        lp.Q.value = 0.45;
        node.connect(lp);
        node = lp;
      }
      const dry = ctx.createGain();
      dry.gain.value = opts.dry == null ? 1 : opts.dry;
      node.connect(dry);
      dry.connect(this.master);

      const wet = ctx.createGain();
      wet.gain.value = opts.wet == null ? 0.3 : opts.wet;
      node.connect(wet);
      wet.connect(this.reverb);

      this.buses[name] = input;
    }

    _makeNoise(seconds) {
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buffer.getChannelData(0);
      let seed = 123456789;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        d[i] = (seed / 4294967296) * 2 - 1;
      }
      return buffer;
    }

    _buildReverb(ctx, input) {
      const sr = ctx.sampleRate;
      const k = sr / 44100;
      const combTunings = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
      const allpassTunings = [556, 441, 341, 225];
      const spread = Math.round(23 * k);
      const rt60 = 3.0;

      for (let ch = 0; ch < 2; ch++) {
        const net = ctx.createGain();
        net.gain.value = 1;
        // Every comb receives the same (attenuated) send.
        const feed = ctx.createGain();
        feed.gain.value = 0.021;
        input.connect(feed);

        for (let i = 0; i < combTunings.length; i++) {
          const d = (combTunings[i] + ch * spread) * k;
          const delay = ctx.createDelay(0.1);
          delay.delayTime.value = d / sr;
          // Feedback chosen for a ~3 s decay at this delay length.
          const fb = ctx.createGain();
          fb.gain.value = Math.pow(10, (-3 * (d / sr)) / rt60);
          // A one-pole low-pass for the loop. (A BiquadFilter inside a Web
          // Audio feedback cycle can go unstable in Chromium; an IIR filter
          // one-pole is well behaved and gives the same warm roll-off.)
          const a = 0.36;
          const damp = ctx.createIIRFilter([1 - a], [1, -a]);
          feed.connect(delay);
          delay.connect(damp);
          damp.connect(fb);
          fb.connect(delay);
          delay.connect(net);
        }

        let node = net;
        for (let i = 0; i < allpassTunings.length; i++) {
          const d = (allpassTunings[i] + ch * spread * 0.5) * k;
          const delay = ctx.createDelay(0.1);
          delay.delayTime.value = d / sr;
          const fb = ctx.createGain();
          fb.gain.value = 0.5;
          const inv = ctx.createGain();
          inv.gain.value = -1;
          const apOut = ctx.createGain();
          apOut.gain.value = 1;
          node.connect(delay);
          node.connect(inv);
          inv.connect(apOut);
          delay.connect(apOut);
          delay.connect(fb);
          fb.connect(delay);
          node = apOut;
        }

        if (ctx.createStereoPanner) {
          const pan = ctx.createStereoPanner();
          pan.pan.value = ch ? 0.85 : -0.85;
          node.connect(pan);
          pan.connect(this.master);
        } else {
          node.connect(this.master);
        }
      }
    }

    _panner(pan, destination) {
      const ctx = this.ctx;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, pan || 0));
        p.connect(destination);
        return p;
      }
      return destination;
    }

    /* ---- Voices --------------------------------------------------------- */

    _piano(t, f, dur, gain, pan, attack) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.pianoWave);
      osc.frequency.value = f;
      osc.detune.value = (Math.random() * 4 - 2) + 1;
      const env = ctx.createGain();
      const peak = Math.max(0.0002, gain);
      const atk = attack || 0.012;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(peak, t + atk);
      env.gain.exponentialRampToValueAtTime(peak * 0.36, t + Math.min(0.42, dur * 0.3));
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const panNode = this._panner(pan || 0, this.buses.piano);
      osc.connect(env);
      env.connect(panNode);
      osc.start(t);
      osc.stop(t + dur + 0.08);
    }

    _bell(t, f, gain, dur, pan, busName, partials) {
      const ctx = this.ctx;
      const bus = this.buses[busName || "bells"];
      const panNode = this._panner(pan || 0, bus);
      const partialList =
        partials === 2
          ? [[1, 1, 1], [2.756, 0.34, 0.58]]
          : [[1, 1, 1], [2.756, 0.36, 0.62], [5.404, 0.14, 0.3]];
      for (let i = 0; i < partialList.length; i++) {
        const ratio = partialList[i][0];
        const amp = partialList[i][1];
        const dscale = partialList[i][2];
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = f * ratio;
        const env = ctx.createGain();
        const peak = Math.max(0.0002, gain * amp);
        const d = Math.max(0.25, dur * dscale);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(peak, t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + d);
        osc.connect(env);
        env.connect(panNode);
        osc.start(t);
        osc.stop(t + d + 0.06);
      }
    }

    _pad(t, f, hold, gain, attack, release) {
      const ctx = this.ctx;
      const env = ctx.createGain();
      const peak = Math.max(0.0002, gain);
      const atk = attack || 0.8;
      const rel = release || 1.1;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + atk);
      env.gain.setValueAtTime(peak, t + hold);
      env.gain.exponentialRampToValueAtTime(0.0001, t + hold + rel);
      env.connect(this.buses.pad);

      const saw = ctx.createOscillator();
      saw.type = "sawtooth";
      saw.frequency.value = f;
      saw.detune.value = -5;
      const tri = ctx.createOscillator();
      tri.type = "sine";
      tri.frequency.value = f;
      tri.detune.value = 6;
      const mix = ctx.createGain();
      mix.gain.value = 0.55;
      saw.connect(mix);
      tri.connect(mix);
      mix.connect(env);
      saw.start(t);
      tri.start(t);
      saw.stop(t + hold + rel + 0.1);
      tri.stop(t + hold + rel + 0.1);
    }

    _cello(t, f, dur, gain) {
      const ctx = this.ctx;
      const env = ctx.createGain();
      const peak = Math.max(0.0002, gain);
      const atk = 0.28;
      const rel = 0.55;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + atk);
      env.gain.setValueAtTime(peak, t + Math.max(atk + 0.05, dur - 0.1));
      env.gain.linearRampToValueAtTime(0.0001, t + dur + rel);

      const saw = ctx.createOscillator();
      saw.type = "sawtooth";
      saw.frequency.value = f;
      const tri = ctx.createOscillator();
      tri.type = "triangle";
      tri.frequency.value = f;
      tri.detune.value = 3;
      const mix = ctx.createGain();
      mix.gain.value = 0.5;
      saw.connect(mix);
      tri.connect(mix);
      mix.connect(env);
      env.connect(this.buses.cello);

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 4.8;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 3.2;
      lfo.connect(lfoGain);
      lfoGain.connect(saw.detune);
      lfoGain.connect(tri.detune);

      const end = t + dur + rel + 0.1;
      saw.start(t);
      tri.start(t);
      lfo.start(t);
      saw.stop(end);
      tri.stop(end);
      lfo.stop(end);
    }

    _bass(t, f, hold, gain) {
      const ctx = this.ctx;
      const env = ctx.createGain();
      const peak = Math.max(0.0002, gain);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.045);
      env.gain.setValueAtTime(peak * 0.82, t + Math.max(0.1, hold - 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.4);
      env.connect(this.buses.bass);

      const a = ctx.createOscillator();
      a.type = "sine";
      a.frequency.value = f;
      const b = ctx.createOscillator();
      b.type = "triangle";
      b.frequency.value = f;
      const mix = ctx.createGain();
      mix.gain.value = 0.45;
      a.connect(env);
      b.connect(mix);
      mix.connect(env);
      a.start(t);
      b.start(t);
      a.stop(t + hold + 0.5);
      b.stop(t + hold + 0.5);
    }

    _jingle(t, gain, pan) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const env = ctx.createGain();
      const peak = Math.max(0.0002, gain);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(peak, t + 0.006);
      env.gain.exponentialRampToValueAtTime(peak * 0.2, t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      const panNode = this._panner(pan || 0, this.buses.sleigh);
      src.connect(env);
      env.connect(panNode);
      const offset = ((t * 7.13) % 2.2 + 2.2) % 2.2;
      src.start(t, offset, 0.2);
      src.stop(t + 0.22);
    }

    _boom(t, gain) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(86, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.9);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(gain, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      osc.connect(env);
      env.connect(this.buses.fx);
      osc.start(t);
      osc.stop(t + 2.3);
    }

    _shimmer(t, dur, gain, f0, f1, q) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(f0 || 900, t);
      bp.frequency.exponentialRampToValueAtTime(f1 || 5200, t + dur * 0.55);
      bp.Q.value = q || 0.9;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gain, t + Math.min(0.45, dur * 0.22));
      env.gain.exponentialRampToValueAtTime(gain * 0.45, t + dur * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp);
      bp.connect(env);
      env.connect(this.buses.fx);
      src.start(t);
      src.stop(t + dur + 0.1);
    }

    /* ---- Ambience ------------------------------------------------------- */

    _startAmbience(t0) {
      const ctx = this.ctx;
      const fade = ctx.createGain();
      fade.gain.setValueAtTime(0.0001, t0);
      fade.gain.exponentialRampToValueAtTime(1, t0 + 3.0);
      fade.connect(this.master);
      const nodes = [];

      // Deep, breathing winter wind.
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 430;
      bp.Q.value = 0.55;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      src.connect(bp);
      bp.connect(g);
      g.connect(fade);
      const lfo1 = ctx.createOscillator();
      lfo1.frequency.value = 0.085;
      const lg1 = ctx.createGain();
      lg1.gain.value = 0.016;
      lfo1.connect(lg1);
      lg1.connect(g.gain);
      const lfo2 = ctx.createOscillator();
      lfo2.frequency.value = 0.047;
      const lg2 = ctx.createGain();
      lg2.gain.value = 115;
      lfo2.connect(lg2);
      lg2.connect(bp.frequency);
      src.start(t0);
      lfo1.start(t0);
      lfo2.start(t0);
      nodes.push(src, lfo1, lfo2);

      // High, airy snow-hiss.
      const src2 = ctx.createBufferSource();
      src2.buffer = this.noiseBuffer;
      src2.loop = true;
      const bp2 = ctx.createBiquadFilter();
      bp2.type = "bandpass";
      bp2.frequency.value = 1700;
      bp2.Q.value = 0.35;
      const g2 = ctx.createGain();
      g2.gain.value = 0.0075;
      src2.connect(bp2);
      bp2.connect(g2);
      g2.connect(fade);
      const lfo3 = ctx.createOscillator();
      lfo3.frequency.value = 0.11;
      const lg3 = ctx.createGain();
      lg3.gain.value = 0.004;
      lfo3.connect(lg3);
      lg3.connect(g2.gain);
      src2.start(t0, 1.1);
      lfo3.start(t0);
      nodes.push(src2, lfo3);

      this.ambientNodes = nodes;
      this.ambientFade = fade;
    }

    /* ---- The score ------------------------------------------------------ */

    start() {
      if (!this.ctx) throw new Error("AudioEngine.init() first");
      if (this.started) return;
      this.started = true;
      const ctx = this.ctx;
      const t0 = ctx.currentTime + 0.12;
      this.scoreStart = t0;
      this._startAmbience(t0);
      this.scheduleScore(t0);
      if (ctx.state === "suspended" && !this._providedContext) {
        ctx.resume().catch(() => {});
      }
    }

    _at(t0, bar, beat) {
      return t0 + bar * BAR + (beat || 0) * BEAT;
    }

    scheduleScore(t0) {
      const at = (b, beat) => this._at(t0, b, beat);
      const chordAt = (b) => CHORDS[BAR_CHORDS[b]];

      /* Pads */
      for (let b = 0; b < 50; b++) {
        const chord = chordAt(b);
        let gain;
        let hold = BAR + 0.18;
        let rel = 1.15;
        if (b < 4) gain = 0.034;
        else if (b < 12) gain = 0.042;
        else if (b < 20) gain = 0.052;
        else if (b === 20) gain = 0.056;
        else if (b === 21) gain = 0.065;
        else if (b === 22) gain = 0.076;
        else if (b < 31) gain = 0.08;
        else if (b < 37) gain = 0.06;
        else if (b === 37) {
          gain = 0.092;
          hold = 3.7;
          rel = 2.6;
        } else {
          const k = b - 38;
          gain = Math.max(0.011, 0.045 * (1 - k / 13));
          hold = BAR + 0.5;
          rel = 1.8;
        }
        chord.pad.forEach((n, i) => {
          const stagger = b === 37 ? i * 0.055 : i * 0.012;
          this._pad(at(b) + stagger, freq(n), hold, gain, 0.8, rel);
        });
      }

      /* Cello */
      for (let b = 12; b <= 37; b++) {
        const chord = chordAt(b);
        let gain;
        if (b < 20) gain = 0.048;
        else if (b === 20) gain = 0.05;
        else if (b === 21) gain = 0.06;
        else if (b === 22) gain = 0.07;
        else if (b < 31) gain = 0.082;
        else if (b < 37) gain = 0.058;
        else gain = 0.09;
        const dur = b === 37 ? 4.2 : BAR * 0.98;
        this._cello(at(b) + 0.01, freq(chord.cello), dur, gain);
      }

      /* Bass */
      for (let b = 8; b <= 46; b++) {
        const chord = chordAt(b);
        let gain;
        let hold = BAR * 0.92;
        if (b < 12) gain = 0.06;
        else if (b < 20) gain = 0.083;
        else if (b === 20) gain = 0.085;
        else if (b === 21) gain = 0.098;
        else if (b === 22) gain = 0.112;
        else if (b < 31) gain = 0.12;
        else if (b < 37) gain = 0.085;
        else if (b === 37) {
          gain = 0.125;
          hold = 4.0;
        } else {
          const k = b - 38;
          gain = Math.max(0.008, 0.052 * (1 - k / 12));
          hold = BAR * 0.96;
        }
        if (b === 45 || b === 46) chord.bass = chord.bass || "D2";
        this._bass(at(b) + 0.015, freq(chord.bass), hold, gain);
      }

      /* Piano arpeggios */
      for (let b = 3; b <= 36; b++) {
        const chord = chordAt(b);
        const pattern = [0, 1, 2, 3, 4, 3];
        let base;
        if (b === 3) base = 0.068;
        else if (b < 8) base = 0.075;
        else if (b < 12) base = 0.083;
        else if (b < 20) base = 0.098;
        else if (b <= 22) base = 0.1 + (b - 20) * 0.014;
        else if (b < 31) base = 0.108;
        else base = 0.082;
        const accents = [1.0, 0.7, 0.87, 0.68, 0.92, 0.7];
        for (let i = 0; i < 6; i++) {
          const f = freq(chord.arp[pattern[i]]);
          const t = at(b, i * 0.5) + (i % 2) * 0.012;
          const pan = i % 2 === 0 ? -0.16 : 0.12;
          this._piano(t, f, accents[i] > 0.8 ? 3.2 : 2.5, base * accents[i], pan);
        }
        // Sparkling high piano answers in the full section.
        if (b >= 23 && b <= 30) {
          const topNotes = [chord.arp[2], chord.arp[3], chord.arp[4]];
          const offs = [0.5, 1.5, 2.5];
          for (let j = 0; j < 3; j++) {
            this._piano(at(b, offs[j]) + 0.02, freq(topNotes[j]) * 2, 2.2, 0.036, j % 2 ? 0.35 : -0.35);
          }
        }
      }

      /* Final rolled chord at bar 37 (92.5s) */
      const finalNotes = ["D2", "D3", "A3", "D4", "F#4", "A4", "D5", "F#5"];
      finalNotes.forEach((n, i) => {
        const g = i === 0 ? 0.14 : i < 4 ? 0.11 : 0.09;
        this._piano(at(37) + 0.02 + i * 0.068, freq(n), 5.6, g, (i - 3.5) * 0.1);
      });

      /* Coda: sparse, fading piano */
      for (let b = 38; b <= 45; b++) {
        const chord = chordAt(b);
        const k = b - 38;
        const g = Math.max(0.018, 0.052 * (1 - k / 10));
        const notes = [chord.arp[0], chord.arp[2], chord.arp[4]];
        notes.forEach((n, i) => {
          this._piano(at(b, i) + 0.015, freq(n), 3.6, g * (i === 0 ? 1 : 0.84), i % 2 ? 0.16 : -0.14);
        });
      }

      /* Melody phrases */
      this._playPhrase(t0, PHRASE_A, 4, { piano: 0.118, bell: 0.034, bellOct: 2 });
      this._playPhrase(t0, PHRASE_B, 12, { bell: 0.084, piano: 0.078, bellOct: 1 });
      this._playPhrase(t0, PHRASE_BUILD, 20, {
        bell: 0.088,
        piano: 0.105,
        bellOct: 1,
        ramp: (bi, len) => 0.82 + (bi / Math.max(1, len - 0.001)) * 0.34,
      });
      this._playPhrase(t0, PHRASE_C, 23, { bell: 0.105, piano: 0.095, bellOct: 1 });
      this._playPhrase(t0, PHRASE_D, 31, { piano: 0.108, bell: 0.04, bellOct: 2 });

      /* Windows waking, 31.0–39.4s */
      for (let i = 0; i < WINDOW_CHIMES.length; i++) {
        const t = t0 + 31.12 + i * 0.5;
        const g = 0.03 + i * 0.0014;
        this._bell(t, freq(WINDOW_CHIMES[i]), g, 2.8, i % 2 ? 0.42 : -0.42, "bells", 3);
      }

      /* Tree lights waking, 43.8–54.2s */
      for (let i = 0; i < TREE_CHIMES.length; i++) {
        const t = t0 + 43.86 + i * 0.63;
        const g = 0.03 + i * 0.0019;
        this._bell(t, freq(TREE_CHIMES[i]), g, 2.5, i % 2 ? -0.36 : 0.36, "bells", 2);
        if (i % 3 === 1) {
          this._piano(t + 0.06, freq(TREE_CHIMES[i]) * 0.5, 2.4, 0.045, 0.1);
        }
      }

      /* Rising glissando into the star, 54.85–57.3s */
      for (let i = 0; i < GLISS.length; i++) {
        const t = t0 + 54.85 + i * 0.245;
        const g = 0.034 + i * 0.0062;
        this._bell(t, freq(GLISS[i]), g, 2.1, i % 2 ? 0.4 : -0.4, "bells", 3);
      }

      /* Sleigh bells */
      for (let b = 15; b <= 36; b++) {
        const inFull = b >= 23 && b <= 30;
        const inBuild = b >= 20 && b <= 22;
        const inSoft = (b >= 15 && b <= 19) || (b >= 33 && b <= 36);
        if (!inFull && !inBuild && !inSoft) continue;
        let base = inFull ? 0.047 : inSoft ? 0.034 : 0.03 + (b - 20) * 0.007;
        const rel = inFull ? [0.3, 0.15, 0.6, 0.18, 0.58, 0.16] : [0.42, 0.2, 0.32, 0.2, 0.32, 0.2];
        for (let e = 0; e < 6; e++) {
          this._jingle(at(b, e * 0.5) + 0.012, base * rel[e], e % 2 ? 0.24 : -0.24);
        }
      }

      /* ✦ Star ignition — bar 23, 57.5s ✦ */
      const tStar = at(23);
      this._boom(tStar, 0.32);
      this._shimmer(tStar, 4.8, 0.075, 700, 5200, 0.8);
      this._pad(tStar, freq("D2"), 3.4, 0.06, 0.08, 2.8);
      const starBells = [
        ["D5", 0.0, 0.11, -0.1],
        ["A5", 0.055, 0.1, 0.2],
        ["D6", 0.11, 0.115, -0.25],
        ["F#6", 0.18, 0.105, 0.3],
        ["A6", 0.27, 0.09, -0.35],
        ["D7", 0.38, 0.075, 0.4],
        ["B6", 0.52, 0.06, -0.2],
        ["F#6", 0.7, 0.05, 0.15],
      ];
      starBells.forEach((b) => {
        this._bell(tStar + b[1], freq(b[0]), b[2], 4.4, b[3], "bells", 3);
      });
      ["D3", "A3", "D4", "F#4", "A4", "D5", "F#5", "A5"].forEach((n, i) => {
        this._piano(tStar + 0.02 + i * 0.03, freq(n), 4.8, 0.088, (i - 3.5) * 0.12);
      });
      this._jingle(tStar + 0.01, 0.05, 0);
      this._jingle(tStar + 0.24, 0.035, -0.3);
      this._jingle(tStar + 0.42, 0.03, 0.3);

      /* High sparkles through the full section */
      const sparkleNotes = ["D6", "F#6", "A6", "E6", "B6", "D6", "A6", "F#6"];
      for (let b = 24; b <= 30; b++) {
        for (let j = 0; j < 2; j++) {
          const t = at(b, j * 1.5 + 0.75);
          this._bell(t, freq(sparkleNotes[(b + j * 3) % sparkleNotes.length]), 0.026, 2.2, j ? 0.45 : -0.45, "bells", 2);
        }
      }

      /* Final bell motif over the last chord (92.5s) */
      [["A5", 37, 0.35], ["D6", 37, 0.95], ["F#6", 37, 1.55], ["A6", 37, 2.2]].forEach((n) => {
        this._bell(at(n[1], n[2]), freq(n[0]), 0.06, 4.2, (n[2] - 1.2) * 0.25, "bells", 3);
      });

      /* Coda bells */
      CODA_MELODY.forEach((m, i) => {
        const t = at(m[0], m[1]);
        const g = Math.max(0.022, 0.055 * (1 - i / (CODA_MELODY.length + 4)));
        this._bell(t, freq(m[2]), g, 3.8, i % 2 ? 0.25 : -0.25, "bells", 3);
      });
    }

    _playPhrase(t0, phrase, startBar, opts) {
      const at = (b, beat) => this._at(t0, b, beat);
      phrase.forEach((bar, bi) => {
        const scale = opts.ramp ? opts.ramp(bi, phrase.length) : 1;
        bar.forEach((ev, ni) => {
          const beat = ev[0];
          const beats = ev[1];
          const f = freq(ev[2]);
          const t = at(startBar + bi, beat);
          const pan = ((ni % 3) - 1) * 0.07;
          if (opts.piano) {
            const pd = beats * BEAT * 1.35 + 1.35;
            this._piano(t, f, pd, opts.piano * scale, pan);
          }
          if (opts.bell) {
            const bd = Math.min(4.0, beats * BEAT * 1.2 + 1.9);
            this._bell(
              t + 0.012,
              f * (opts.bellOct || 1),
              opts.bell * scale,
              bd,
              0.16 + pan,
              "bells",
              3
            );
          }
        });
      });
    }

    /* ---- Interaction ---------------------------------------------------- */

    async resume() {
      if (this.ctx && this.ctx.state === "suspended") {
        try {
          await this.ctx.resume();
        } catch (err) {
          /* ignored */
        }
      }
    }

    async suspend() {
      if (this.ctx && this.ctx.state === "running") {
        try {
          await this.ctx.suspend();
        } catch (err) {
          /* ignored */
        }
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const param = this.master.gain;
      const target = this.muted ? 0.0001 : VOLUME;
      try {
        param.cancelScheduledValues(now);
        param.setTargetAtTime(target, now, 0.045);
      } catch (err) {
        param.value = target;
      }
    }

    // A little bell for every lantern released into the night.
    lanternChime(strong) {
      if (!this.ctx || this.ctx.state !== "running" || !this.ready) return;
      const now = this.ctx.currentTime + 0.02;
      const notes = this.lanternNotes;
      // A little more melodic freedom than a strict cycle.
      const pick = notes[Math.floor(Math.random() * notes.length)];
      const base = strong ? 0.13 : 0.06;
      const pan = Math.random() * 1.2 - 0.6;
      this._bell(now, freq(pick), base, 2.7, pan, "sfx", 3);
      if (strong) {
        const second = notes[(notes.indexOf(pick) + 2) % notes.length];
        this._bell(now + 0.09, freq(second) * 2, 0.045, 2.5, -pan, "sfx", 2);
      }
    }

    dispose() {
      this.started = false;
      this.ready = false;
      this.buses = {};
      this.ambientNodes = [];
      if (this.ctx && !this._providedContext) {
        try {
          this.ctx.close();
        } catch (err) {
          /* ignored */
        }
      }
      this.ctx = null;
      this.master = null;
    }
  }

  window.LongestNightAudio = AudioEngine;
})();

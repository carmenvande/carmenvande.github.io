/* A Christmas Moment — script */

(() => {
  "use strict";

  // ---------- Elements ----------
  const canvas = document.getElementById("snowCanvas");
  const ctx = canvas.getContext("2d");
  const starsContainer = document.querySelector(".stars");
  const soundBtn = document.getElementById("soundBtn");
  const snowBtn = document.getElementById("snowBtn");
  const body = document.body;

  // ---------- State ----------
  let width, height;
  let snowEnabled = true;
  let audioEnabled = false;
  let audioCtx = null;
  let musicInterval = null;
  let snowParticles = [];
  let burstParticles = [];

  // ---------- Resize ----------
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // ---------- Stars ----------
  function createStars(count = 120) {
    starsContainer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const star = document.createElement("div");
      star.className = "star";
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const dur = 2 + Math.random() * 4;
      const delay = Math.random() * 5;
      star.style.left = `${x}%`;
      star.style.top = `${y}%`;
      star.style.setProperty("--dur", `${dur}s`);
      star.style.setProperty("--delay", `${delay}s`);
      starsContainer.appendChild(star);
    }
  }
  createStars();

  // ---------- Snow ----------
  class Snowflake {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * width;
      this.y = -10 - Math.random() * 40;
      this.vx = (Math.random() - 0.5) * 0.6;
      this.vy = 1 + Math.random() * 1.5;
      this.size = 2 + Math.random() * 3;
      this.opacity = 0.4 + Math.random() * 0.6;
      this.drift = Math.random() * Math.PI * 2;
      this.driftSpeed = 0.01 + Math.random() * 0.02;
    }
    update() {
      this.x += this.vx + Math.sin(this.drift) * 0.5;
      this.y += this.vy;
      this.drift += this.driftSpeed;
      if (this.y > height + 10) this.reset();
      if (this.x < -10) this.x = width + 10;
      if (this.x > width + 10) this.x = -10;
    }
    draw() {
      ctx.globalAlpha = this.opacity;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  class BurstParticle {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed - 1;
      this.size = 2 + Math.random() * 2;
      this.life = 1.0;
      this.decay = 0.015 + Math.random() * 0.02;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vy += 0.12; // gravity
      this.life -= this.decay;
      return this.life > 0;
    }
    draw() {
      ctx.globalAlpha = this.life;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function spawnBurst(x, y) {
    for (let i = 0; i < 14; i++) burstParticles.push(new BurstParticle(x, y));
  }

  function initSnow() {
    snowParticles = [];
    const count = Math.min(width / 6, 90);
    for (let i = 0; i < count; i++) snowParticles.push(new Snowflake());
  }
  initSnow();

  // ---------- Audio (Web Audio API synthesis) ----------
  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function playTone(freq, duration, type = "sine", vol = 0.08, when = 0) {
    if (!audioEnabled || !audioCtx) return;
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  function playChord(notes, duration, vol = 0.05) {
    notes.forEach((f) => playTone(f, duration, "sine", vol));
  }

  // A gentle bell-like Christmas motif (in C major)
  const MELODY = [
    { f: 523.25, d: 0.5 }, // C5
    { f: 659.25, d: 0.5 }, // E5
    { f: 783.99, d: 0.7 }, // G5
    { f: 659.25, d: 0.5 }, // E5
    { f: 523.25, d: 0.5 }, // C5
    { f: 440.00, d: 0.7 }, // A4
    { f: 523.25, d: 0.5 }, // C5
    { f: 440.00, d: 0.7 }, // A4
    { f: 392.00, d: 1.0 }, // G4
    null, // rest
    { f: 587.33, d: 0.5 }, // D5
    { f: 523.25, d: 0.5 }, // C5
    { f: 440.00, d: 0.7 }, // A4
    { f: 392.00, d: 1.0 }, // G4
  ];

  let noteIndex = 0;
  function playNextNote() {
    if (!audioEnabled) return;
    ensureAudio();
    const note = MELODY[noteIndex];
    noteIndex = (noteIndex + 1) % MELODY.length;
    if (note) {
      playTone(note.f, note.d, "triangle", 0.10);
      // soft harmony
      playTone(note.f * 0.5, note.d * 1.5, "sine", 0.04);
    }
  }

  function startMusic() {
    if (musicInterval) return;
    ensureAudio();
    playNextNote(); // first note immediately
    musicInterval = setInterval(playNextNote, 700);
  }

  function stopMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
    noteIndex = 0;
  }

  // ---------- Controls ----------
  soundBtn.addEventListener("click", () => {
    audioEnabled = !audioEnabled;
    soundBtn.setAttribute("aria-pressed", String(audioEnabled));
    if (audioEnabled) startMusic();
    else stopMusic();
  });

  snowBtn.addEventListener("click", () => {
    snowEnabled = !snowEnabled;
    snowBtn.setAttribute("aria-pressed", String(snowEnabled));
    if (snowEnabled) body.classList.remove("snow-off");
    else body.classList.add("snow-off");
  });

  // Click/tap to burst snow + play a chime
  canvas.addEventListener("pointerdown", (e) => {
    spawnBurst(e.clientX, e.clientY);
    ensureAudio();
    if (audioEnabled) playTone(880, 0.3, "sine", 0.12);
  });

  // ---------- Animation loop ----------
  function loop() {
    ctx.clearRect(0, 0, width, height);

    if (snowEnabled) {
      snowParticles.forEach((fl) => {
        fl.update();
        fl.draw();
      });
    }

    burstParticles = burstParticles.filter((p) => p.update());
    burstParticles.forEach((p) => p.draw());

    requestAnimationFrame(loop);
  }
  loop();

})();

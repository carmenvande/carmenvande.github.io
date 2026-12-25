'use strict';

/* ============================================================
   "Midnight on Christmas Eve"
   Animated winter night scene (canvas) + synthesized sound
   ============================================================ */

/* ---------------- helpers ---------------- */
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, n) { return a + (b - a) * n; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/* ---------------- canvas setup ---------------- */
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

let W = 0, H = 0, DPR = 1;
let horizonY = 0;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 1.6);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.max(1, Math.round(W * DPR));
  canvas.height = Math.max(1, Math.round(H * DPR));
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  horizonY = Math.floor(H * 0.84);
  initLayout();
}

window.addEventListener('resize', resize);

/* ---------------- scene state ---------------- */
const scene = {
  stars: [],
  flakes: [],
  shoot: null,
  tree: null,
  snowman: null,
  groundLights: [],
  sparkles: [],
  moon: { x: 0, y: 0, r: 0, craters: [] },
  groundY: 0
};
scene.groundY = horizonY;

let T = 0;           // scene time in seconds
let rafId = null;

/* ---------------- layout building ---------------- */
function initLayout() {
  scene.groundY = horizonY;
  scene.sparkles = [];

  // stars
  const nStars = Math.min(240, Math.max(60, Math.floor((W * H) / 5000)));
  scene.stars = [];
  for (let i = 0; i < nStars; i++) {
    scene.stars.push({
      x: rand(0, W),
      y: rand(0, horizonY * 0.95),
      r: rand(0.4, 1.7),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.4, 2.2),
      tw: pick(['#ffffff', '#cfe4ff', '#ffe9f3', '#fdf6d8'])
    });
  }

  // snowflakes
  const nFlakes = Math.min(220, Math.max(90, Math.floor((W * H) / 4000)));
  scene.flakes = [];
  for (let i = 0; i < nFlakes; i++) {
    scene.flakes.push({
      x: rand(0, W),
      y: rand(-H, 0),
      r: rand(0.6, 2.4),
      speed: rand(0.4, 1.7),
      phase: rand(0, Math.PI * 2),
      sway: rand(0.2, 0.9)
    });
  }

  // moon
  scene.moon.x = W * 0.76;
  scene.moon.y = H * 0.22;
  scene.moon.r = Math.min(W, H) * 0.085;
  scene.moon.craters = [
    { x: -0.28, y: -0.2, rx: 0.16, ry: 0.1, r: 0.5 },
    { x: 0.22, y: 0.12, rx: 0.2, ry: 0.13, r: 0.35 },
    { x: 0.05, y: -0.32, rx: 0.12, ry: 0.08, r: 0.3 }
  ];

  // christmas tree
  const treeX = clamp(W * 0.2, 40, W * 0.4);
  const baseY = horizonY + 4;
  const trunkH = 64;
  const layers = [
    { halfW: 54, height: 92 },
    { halfW: 108, height: 190 },
    { halfW: 168, height: 300 }
  ];
  scene.tree = { x: treeX, baseY: baseY, trunkH: trunkH, layers: layers, ornaments: [] };
  scene.tree.star = { x: treeX, y: baseY - trunkH - layers[2].height - 24, r: 18, phase: rand(0, Math.PI * 2) };

  // ornaments on the tree (on the silhouette edges)
  for (const L of layers) {
    for (const f of [0.25, 0.55, 0.85]) {
      for (const side of [-1, 1]) {
        scene.tree.ornaments.push({
          x: treeX + side * (1 - f) * L.halfW,
          y: baseY - f * L.height,
          r: rand(8, 13),
          color: pick(['#e5484d', '#ffb020', '#4fd1c5', '#ff6fb5', '#9d7bff']),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.8, 1.7)
        });
      }
    }
  }

  // snowman
  const snowX = clamp(W * 0.78, W * 0.45, W - 40);
  scene.snowman = { x: snowX, baseY: horizonY + 2 };

  // path of lights between tree and snowman
  const nLights = 16;
  scene.groundLights = [];
  for (let i = 0; i <= nLights; i++) {
    const f = i / nLights;
    scene.groundLights.push({
      x: lerp(scene.tree.x, snowX, f),
      y: horizonY + 16 + Math.sin(f * Math.PI) * 12,
      phase: rand(0, Math.PI * 2)
    });
  }
}

/* ---------------- magic sparkles ---------------- */
function updateSparkles(dt) {
  if (Math.random() < 0.003 && scene.sparkles.length < 6) {
    scene.sparkles.push({
      x: rand(0, W),
      y: rand(0, horizonY * 0.9),
      r: rand(2, 5),
      phase: rand(0, Math.PI * 2),
      life: rand(1.5, 3.5)
    });
  }
  for (let i = scene.sparkles.length - 1; i >= 0; i--) {
    const sp = scene.sparkles[i];
    sp.life -= dt;
    sp.y += dt * 6;
    if (sp.life <= 0) scene.sparkles.splice(i, 1);
  }
}

function drawSparkles() {
  for (const sp of scene.sparkles) {
    const tw = 0.5 + 0.5 * Math.sin(T * 5 + sp.phase);
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillStyle = '#bfe3ff';
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r * (0.6 + 0.4 * tw), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ---------------- drawing helpers ---------------- */
function starPath(x, y, r, points, rot) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = (i % 2 === 0) ? r : r * 0.45;
    const a = rot + (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSky() {
  // slowly breathing night sky
  const pulse = 0.5 + 0.5 * Math.sin(T * 0.04);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgb(' + (4 + pulse * 6) + ', ' + (7 + pulse * 4) + ', ' + (22 + pulse * 10) + ')');
  g.addColorStop(0.62, 'rgb(' + (10 + pulse * 5) + ', ' + (16 + pulse * 4) + ', ' + (44 + pulse * 12) + ')');
  g.addColorStop(1, 'rgb(' + (36 + pulse * 8) + ', ' + (46 + pulse * 6) + ', ' + (88 + pulse * 14) + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawStars() {
  for (const s of scene.stars) {
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(T * s.speed + s.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.tw;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon() {
  const m = scene.moon;

  // halo
  const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.4, m.x, m.y, m.r * 2.6);
  halo.addColorStop(0, 'rgba(230, 238, 255, 0.28)');
  halo.addColorStop(1, 'rgba(230, 238, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // body
  const body = ctx.createRadialGradient(m.x - m.r * 0.3, m.y - m.r * 0.3, m.r * 0.1, m.x, m.y, m.r);
  body.addColorStop(0, '#fffdf0');
  body.addColorStop(0.7, '#f2edd9');
  body.addColorStop(1, '#d8d1b4');
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  // craters
  for (const c of m.craters) {
    ctx.beginPath();
    ctx.ellipse(m.x + c.x * m.r, m.y + c.y * m.r, c.rx * m.r, c.ry * m.r, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 110, 90, 0.16)';
    ctx.fill();
  }
}

function drawGround() {
  // snow ground
  const g = ctx.createLinearGradient(0, horizonY, 0, H);
  g.addColorStop(0, 'rgb(232, 242, 250)');
  g.addColorStop(1, 'rgb(186, 202, 228)');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  // back hill
  ctx.beginPath();
  ctx.moveTo(-20, H);
  ctx.lineTo(-20, horizonY + 6);
  ctx.bezierCurveTo(W * 0.18, horizonY - 46, W * 0.42, horizonY + 34, W * 0.58, horizonY + 4);
  ctx.bezierCurveTo(W * 0.78, horizonY - 56, W * 0.94, horizonY + 26, W + 20, horizonY + 2);
  ctx.lineTo(W + 20, H);
  ctx.closePath();
  ctx.fillStyle = 'rgba(246, 250, 255, 0.95)';
  ctx.fill();

  // front hill (darker)
  ctx.beginPath();
  ctx.moveTo(-20, H);
  ctx.lineTo(-20, horizonY + 14);
  ctx.bezierCurveTo(W * 0.3, horizonY - 30, W * 0.6, horizonY + 44, W * 0.9, horizonY + 6);
  ctx.bezierCurveTo(W * 0.97, horizonY - 26, W + 20, horizonY + 18, W + 20, H);
  ctx.lineTo(W + 20, horizonY + 14);
  ctx.closePath();
  ctx.fillStyle = 'rgba(214, 228, 246, 0.9)';
  ctx.fill();
}

function drawShadows() {
  // soft contact shadows under the tree and the snowman
  function shadow(cx, rx, ry) {
    const g = ctx.createRadialGradient(cx, horizonY + 8, 8, cx, horizonY + 8, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(30, 45, 70, 0.16)');
    g.addColorStop(1, 'rgba(30, 45, 70, 0)');
    ctx.beginPath();
    ctx.ellipse(cx, horizonY + 8, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }
  shadow(scene.tree.x, 120, 16);
  shadow(scene.snowman.x, 95, 20);
}

function drawTree() {
  const T = scene.tree;

  // gentle sway
  ctx.save();
  ctx.translate(0, Math.sin(T * 0.6) * 1.5);

  // trunk
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(T.x - 13, T.baseY - T.trunkH, 26, T.trunkH);

  // foliage layers (top layer first)
  for (let i = T.layers.length - 1; i >= 0; i--) {
    const L = T.layers[i];
    ctx.beginPath();
    ctx.moveTo(T.x - L.halfW, T.baseY);
    ctx.lineTo(T.x + L.halfW, T.baseY);
    ctx.lineTo(T.x, T.baseY - L.height);
    ctx.closePath();
    const g = ctx.createLinearGradient(T.x - L.halfW, T.baseY - L.height, T.x + L.halfW, T.baseY);
    g.addColorStop(0, '#3f8f66');
    g.addColorStop(1, '#1e5c40');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ornaments
  for (const o of T.ornaments) {
    const pulse = 0.72 + 0.28 * Math.sin(T * o.speed + o.phase);
    const bobY = o.y + Math.sin(T * o.speed + o.phase) * 2;
    ctx.save();
    ctx.shadowColor = o.color;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(o.x, bobY, o.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = o.color;
    ctx.fill();
    ctx.restore();
    const tw = 0.5 + 0.5 * Math.sin(T * o.speed * 2 + o.phase);
    ctx.beginPath();
    ctx.arc(o.x, bobY, o.r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.5 * tw) + ')';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // topper star (twinkling)
  const s = T.star;
  const sR = s.r * (1 + 0.15 * Math.sin(T * 1.6 + s.phase));
  ctx.save();
  ctx.shadowColor = '#ffd75e';
  ctx.shadowBlur = 18;
  starPath(s.x, s.y, sR, 5, T * 0.5);
  ctx.fillStyle = '#ffd75e';
  ctx.fill();
  ctx.restore();
  ctx.restore(); // end sway transform
}

function drawSnowman() {
  const S = scene.snowman;
  const bob = Math.sin(T * 0.9) * 2;
  const cx = S.x;
  const baseY = S.baseY;

  // arms (behind the body)
  ctx.strokeStyle = '#e8eefb';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 52, baseY - 12 + bob);
  ctx.lineTo(cx - 82, baseY + 14 + bob);
  ctx.moveTo(cx + 52, baseY - 12 + bob);
  ctx.lineTo(cx + 82, baseY + 14 + bob);
  ctx.stroke();

  const c1 = { x: cx, y: baseY - 30 + bob, r: 54 };
  const c2 = { x: cx, y: baseY + 2 + bob, r: 42 };
  const c3 = { x: cx, y: baseY + 14 + bob, r: 30 };

  function drawBall(c) {
    const g = ctx.createRadialGradient(c.x - c.r * 0.35, c.y - c.r * 0.4, c.r * 0.1, c.x, c.y, c.r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.75, '#f4f8ff');
    g.addColorStop(1, '#d5e0f2');
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    // top highlight
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * 0.55, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  drawBall(c1);
  drawBall(c2);
  drawBall(c3);

  // eyes
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.arc(cx - 18, baseY - 72 + bob, 6.5, 0, Math.PI * 2);
  ctx.arc(cx + 18, baseY - 72 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // smile
  ctx.beginPath();
  ctx.arc(cx, baseY - 60 + bob, 15, Math.PI, Math.PI * 2);
  ctx.strokeStyle = '#1a1a2e';
  ctx.lineWidth = 3;
  ctx.stroke();

  // carrot
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(cx + 52, baseY - 68 + bob);
  ctx.lineTo(cx + 70, baseY - 60 + bob);
  ctx.lineTo(cx + 52, baseY - 52 + bob);
  ctx.closePath();
  ctx.fill();

  // scarf around middle ball
  ctx.beginPath();
  ctx.arc(cx, c2.y, c2.r, Math.PI * 1.1, Math.PI * 1.9);
  ctx.strokeStyle = '#e5484d';
  ctx.lineWidth = 12;
  ctx.stroke();
  // scarf tail
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.moveTo(cx + 40, c2.y + 18 + bob);
  ctx.lineTo(cx + 58, c2.y + 34 + bob);
  ctx.lineTo(cx + 40, c2.y + 34 + bob);
  ctx.closePath();
  ctx.fill();

  // buttons
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.arc(cx - 36, c2.y + 8 + bob, 5, 0, Math.PI * 2);
  ctx.arc(cx + 36, c2.y + 8 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGroundLights() {
  const colors = ['#ff5b6a', '#4fd1c5'];
  for (let i = 0; i < scene.groundLights.length; i++) {
    const l = scene.groundLights[i];
    const on = Math.sin(T * 2.2 + l.phase) > -0.25;
    const a = on ? 1 : 0.15;
    ctx.globalAlpha = a;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(l.x, l.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFlakes() {
  for (const f of scene.flakes) {
    f.y += f.speed * dtGlobal;
    f.x += Math.sin(T * 0.6 + f.phase) * f.sway * 0.4 * dtGlobal;
    if (f.y > H + 4) { f.y = -4; f.x = rand(0, W); }
    if (f.x < -4) f.x = W + 4;
    if (f.x > W + 4) f.x = -4;
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

let dtGlobal = 0;

function drawShootingStar() {
  if (!scene.shoot) return;
  const s = scene.shoot;
  s.x += s.vx * dtGlobal;
  s.y += s.vy * dtGlobal;
  s.life -= dtGlobal;
  if (s.life <= 0 || s.y < -10 || s.y > horizonY) { scene.shoot = null; return; }
  // trail
  const tx = s.x - s.vx * 0.14 * dtGlobal;
  const ty = s.y - s.vy * 0.14 * dtGlobal;
  const grad = ctx.createLinearGradient(tx, ty, s.x, s.y);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.9)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(s.x, s.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

/* ---------------- main draw ---------------- */
function draw() {
  // dtGlobal is synced by the animation loop before each frame
  updateSparkles(dtGlobal);
  drawSky();
  drawStars();
  drawMoon();
  if (Math.random() < 0.004 && !scene.shoot) {
    scene.shoot = {
      x: rand(W * 0.7, W), y: rand(0, horizonY * 0.6),
      vx: rand(5, 8), vy: rand(1.5, 3), life: 1
    };
  }
  drawShootingStar();
  drawGround();
  drawShadows();
  drawTree();
  drawSnowman();
  drawGroundLights();
  drawFlakes();
  drawSparkles();
}

/* ---------------- animation loop ---------------- */
let lastTime = performance.now() / 1000;
function frame(now) {
  const tnow = now / 1000;
  let dt = tnow - lastTime;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  lastTime = tnow;
  dtGlobal = dt;
  T += dt;
  draw();
  rafId = requestAnimationFrame(frame);
}
rafId = requestAnimationFrame(frame);

/* ============================================================
   AUDIO (Web Audio, all synthesized)
   ============================================================ */
let actx = null;
let masterGain = null;
let muted = false;
let audioStarted = false;

function initAudio() {
  if (audioStarted) return;
  audioStarted = true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  actx = new AC();
  masterGain = actx.createGain();
  masterGain.gain.value = muted ? 0 : 1;
  masterGain.connect(actx.destination);

  startWind();
  startSleighBell();
  startHoHoHo();
  startCarol();
}

function setMuted(m) {
  muted = m;
  if (masterGain && actx) {
    masterGain.gain.setTargetAtTime(m ? 0 : 1, actx.currentTime, 0.1);
  }
}

/* --- wind: filtered noise with LFO --- */
function startWind() {
  if (!actx || window.__windStarted) return;
  window.__windStarted = true;
  const len = actx.sampleRate * 2;
  const buffer = actx.createBuffer(1, len, actx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = actx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;

  const filter = actx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 340;
  filter.Q.value = 0.4;

  const lfo = actx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = actx.createGain();
  lfoGain.gain.value = 150;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  const gain = actx.createGain();
  gain.gain.value = 0.045;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();
}

/* --- bell (sleigh bell-ish pluck) --- */
function playBell(freq, when, vol) {
  if (!actx || !masterGain) return;
  const t = (when === undefined) ? actx.currentTime : when;
  const o1 = actx.createOscillator();
  o1.type = 'sine';
  o1.frequency.setValueAtTime(freq, t);
  o1.detune.setValueAtTime(-7, t);
  const o2 = actx.createOscillator();
  o2.type = 'sine';
  o2.frequency.setValueAtTime(freq * 2, t);
  o2.detune.setValueAtTime(6, t);
  const g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol === undefined ? 0.5 : vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
  o1.connect(g);
  o2.connect(g);
  g.connect(masterGain);
  o1.start(t);
  o2.start(t);
  o1.stop(t + 1.8);
  o2.stop(t + 1.8);
}

function playSleighBell() {
  const base = pick([1318.51, 1568.00]);
  playBell(base, actx.currentTime + 0.02, 0.45);
  playBell(base + 523.25, actx.currentTime + 0.04, 0.25);
}

function startSleighBell() {
  if (!actx || window.__sleighStarted) return;
  window.__sleighStarted = true;
  setInterval(() => {
    if (actx && Math.random() < 0.6) playSleighBell();
  }, 900);
}

/* --- "Ho ho ho" --- */
function playHoHoHo() {
  if (!actx) return;
  const seq = [440.0, 349.23, 261.63];
  seq.forEach((f, i) => {
    window.setTimeout(() => playBell(f, actx.currentTime + i * 0.45, 0.32), i * 450);
  });
}

function startHoHoHo() {
  if (!actx || window.__hoHoStarted) return;
  window.__hoHoStarted = true;
  setInterval(() => {
    if (actx && Math.random() < 0.22) playHoHoHo();
  }, 7000);
}

/* --- christmas carol arpeggio (C - G - Am - F) --- */
const carolChords = [
  [261.63, 329.63, 392.00, 523.25],   // C
  [196.00, 246.94, 293.66, 392.00],  // G
  [220.00, 261.63, 329.63, 440.00],  // Am
  [174.61, 220.00, 261.63, 349.23]   // F
];

function startCarol() {
  if (!actx || window.__carolStarted) return;
  window.__carolStarted = true;
  let chordIdx = 0;
  let chordStart = actx.currentTime + 0.4;

  function scheduleChord() {
    const chord = carolChords[chordIdx % carolChords.length];
    chord.forEach((f, i) => {
      playBell(f, chordStart + i * 0.9, 0.3);
    });
    chordIdx++;
    chordStart += chord.length * 0.9;
    window.setTimeout(() => scheduleChord(), chordStart - actx.currentTime + 0.05);
  }
  scheduleChord();
}

/* ============================================================
   UI wiring
   ============================================================ */
const overlay = document.getElementById('overlay');
overlay.addEventListener('click', () => {
  overlay.classList.add('hidden');
  initAudio();
});

const muteBtn = document.getElementById('muteBtn');
muteBtn.addEventListener('click', () => {
  setMuted(!muted);
  muteBtn.textContent = muted ? '🔇 Sound: off' : '🔊 Sound: on';
});

// safety: any click after overlay hides starts audio if needed
document.addEventListener('click', () => initAudio());

// initialize canvas sizing (must run after scene/layout objects exist)
resize();

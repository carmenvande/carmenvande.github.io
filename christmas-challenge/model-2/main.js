/* ══════════════════════════════════════════════════════════
   main.js — the motion: stars, snow, twinkling lights,
   parallax, shooting stars, sparkles, controls.
   ══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const SVGNS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);

  /* ─────────────────────────  TITLE SHIMMER  ───────────────────────── */
  (function splitTitle() {
    const el = $('#title');
    const text = el.textContent.trim();
    el.textContent = '';
    let idx = 0;
    text.split(' ').forEach((word, wi, all) => {
      const w = document.createElement('span');
      w.className = 'word';
      [...word].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = ch;
        s.style.setProperty('--d', (idx * 0.14).toFixed(2) + 's');
        w.appendChild(s);
        idx++;
      });
      el.appendChild(w);
      if (wi < all.length - 1) {
        const sp = document.createElement('span');
        sp.className = 'sp';
        sp.innerHTML = '&nbsp;';
        el.appendChild(sp);
        idx++;
      }
    });
  })();

  /* ─────────────────────────  STARS  ───────────────────────── */
  (function makeStars() {
    const box = $('#stars');
    const n = reduced ? 70 : 150;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      d.className = 'star-dot' + (Math.random() < 0.18 ? ' big' : '');
      d.style.left = (Math.random() * 100).toFixed(2) + '%';
      d.style.top = (Math.random() * 62).toFixed(2) + '%';
      d.style.setProperty('--tw', (1.8 + Math.random() * 4.5).toFixed(2) + 's');
      d.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's');
      frag.appendChild(d);
    }
    box.appendChild(frag);
  })();

  /* ─────────────────────────  TREE LIGHTS  ───────────────────────── */
  const BULB_COLORS = ['#ff5f6d', '#ffc371', '#7ef0c0', '#6ab8ff', '#d78bff', '#fff3a0', '#ff9ecb'];

  (function makeBulbs() {
    const g = $('#bulbs');
    let i = 0;
    ['g1', 'g2', 'g3'].forEach(id => {
      const p = document.getElementById(id);
      if (!p || !p.getTotalLength) return;
      const len = p.getTotalLength();
      const n = 14;
      for (let k = 0; k <= n; k++) {
        const pt = p.getPointAtLength((len * k) / n);
        const r = 3.6 + Math.random() * 1.4;
        const gEl = document.createElementNS(SVGNS, 'g');
        gEl.setAttribute('class', 'bulb');
        gEl.style.setProperty('--c', BULB_COLORS[i % BULB_COLORS.length]);
        gEl.style.setProperty('--d', (-Math.random() * 2.4).toFixed(2) + 's');
        gEl.style.setProperty('--sp', (1.7 + Math.random() * 1.8).toFixed(2) + 's');

        const halo = document.createElementNS(SVGNS, 'circle');
        halo.setAttribute('cx', pt.x.toFixed(2));
        halo.setAttribute('cy', pt.y.toFixed(2));
        halo.setAttribute('r', (r * 3.1).toFixed(2));
        halo.setAttribute('class', 'halo');

        const core = document.createElementNS(SVGNS, 'circle');
        core.setAttribute('cx', pt.x.toFixed(2));
        core.setAttribute('cy', pt.y.toFixed(2));
        core.setAttribute('r', r.toFixed(2));
        core.setAttribute('class', 'core');

        gEl.append(halo, core);
        g.appendChild(gEl);
        i++;
      }
    });
  })();

  /* ─────────────────────────  ORNAMENTS  ───────────────────────── */
  (function makeOrnaments() {
    const g = $('#ornaments');
    const list = [
      [178, 132, 7, '#e0453f'], [222, 140, 6.2, '#ffd76a'], [186, 156, 7, '#6ab8ff'], [214, 158, 6.4, '#e268c0'],
      [162, 226, 8, '#ffd76a'], [238, 230, 7.4, '#e0453f'], [200, 204, 7, '#37c9b4'], [176, 256, 6.2, '#dfe7f5'], [226, 258, 7, '#ff9a4d'],
      [152, 330, 8.6, '#e0453f'], [248, 336, 8, '#6ab8ff'], [200, 300, 8, '#ffd76a'], [166, 366, 7, '#e268c0'], [238, 368, 7.6, '#37c9b4'], [200, 356, 6.4, '#dfe7f5'],
    ];
    list.forEach(([cx, cy, r, col]) => {
      const outer = document.createElementNS(SVGNS, 'g');
      outer.setAttribute('transform', `translate(${cx} ${cy})`);
      const inner = document.createElementNS(SVGNS, 'g');
      inner.setAttribute('class', 'orn');
      inner.style.setProperty('--sw', (3.6 + Math.random() * 2.4).toFixed(2) + 's');
      inner.style.setProperty('--d', (-Math.random() * 4).toFixed(2) + 's');

      const ball = document.createElementNS(SVGNS, 'circle');
      ball.setAttribute('r', r); ball.setAttribute('fill', col);
      ball.setAttribute('stroke', 'rgba(255,255,255,.5)'); ball.setAttribute('stroke-width', '.8');

      const shine = document.createElementNS(SVGNS, 'circle');
      shine.setAttribute('cx', -r * 0.34); shine.setAttribute('cy', -r * 0.36);
      shine.setAttribute('r', r * 0.3); shine.setAttribute('fill', 'rgba(255,255,255,.7)');

      const cap = document.createElementNS(SVGNS, 'rect');
      cap.setAttribute('x', -r * 0.28); cap.setAttribute('y', -r - 5);
      cap.setAttribute('width', r * 0.56); cap.setAttribute('height', 6);
      cap.setAttribute('rx', 1.5); cap.setAttribute('class', 'cap');

      inner.append(ball, shine, cap);
      outer.appendChild(inner);
      g.appendChild(outer);
    });
  })();

  /* ─────────────────────────  SNOW  ───────────────────────── */
  const snow = {
    canvas: $('#snow'), ctx: null, flakes: [], w: 0, h: 0, dpr: 1,
    level: 0, wind: 0, gustT: 0, sprite: null,
    levels: [
      { name: 'gentle', count: 130 },
      { name: 'steady', count: 260 },
      { name: 'blizzard', count: 460 },
    ],
  };

  function makeSprite() {
    const s = document.createElement('canvas');
    s.width = s.height = 64;
    const c = s.getContext('2d');
    const grd = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = grd; c.beginPath(); c.arc(32, 32, 32, 0, 6.2832); c.fill();
    return s;
  }

  function resizeSnow() {
    snow.dpr = Math.min(window.devicePixelRatio || 1, 2);
    snow.w = window.innerWidth; snow.h = window.innerHeight;
    snow.canvas.width = Math.floor(snow.w * snow.dpr);
    snow.canvas.height = Math.floor(snow.h * snow.dpr);
    snow.ctx.setTransform(snow.dpr, 0, 0, snow.dpr, 0, 0);
  }

  function newFlake(anyY) {
    const depth = Math.random();                 // 0 far … 1 near
    const r = 0.7 + depth * depth * 7.5;
    return {
      x: Math.random() * snow.w,
      y: anyY ? Math.random() * snow.h : -20 - Math.random() * 120,
      r,
      depth,
      vy: 14 + depth * 62 + Math.random() * 16,
      sway: 0.5 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + depth * 0.6,
      spin: Math.random() * Math.PI * 2,
    };
  }

  function setLevel(i) {
    snow.level = ((i % snow.levels.length) + snow.levels.length) % snow.levels.length;
    const want = reduced ? Math.min(60, snow.levels[snow.level].count) : snow.levels[snow.level].count;
    while (snow.flakes.length < want) snow.flakes.push(newFlake(true));
    if (snow.flakes.length > want) snow.flakes.length = want;
    $('#snowLevel').textContent = snow.levels[snow.level].name;
    $('#flakesStat').textContent = '❄ ' + snow.flakes.length + ' flakes';
  }

  function drawSnow(dt, t) {
    const c = snow.ctx;
    c.clearRect(0, 0, snow.w, snow.h);

    // gusting wind
    snow.gustT += dt;
    const gust = Math.sin(snow.gustT * 0.35) * 26 + Math.sin(snow.gustT * 0.13) * 16;
    snow.wind += (gust - snow.wind) * Math.min(1, dt * 0.7);

    c.globalCompositeOperation = 'source-over';
    for (const f of snow.flakes) {
      f.phase += dt * f.sway;
      f.spin += dt * 0.6;
      f.x += (snow.wind * (0.25 + f.depth) + Math.sin(f.phase) * (6 + f.depth * 22)) * dt;
      f.y += f.vy * dt;

      if (f.y > snow.h + 24 || f.x > snow.w + 40 || f.x < -40) {
        Object.assign(f, newFlake(false));
        f.y = -20 - Math.random() * 80;
      }

      const a = f.alpha * (0.75 + 0.25 * Math.sin(f.phase * 1.7));
      if (f.r > 4.5) {
        // bokeh flake: soft sprite
        c.globalAlpha = a * 0.8;
        const d = f.r * 3.4;
        c.drawImage(snow.sprite, f.x - d / 2, f.y - d / 2, d, d);
      } else {
        c.globalAlpha = a;
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, 6.2832);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  /* ─────────────────────────  SHOOTING STARS  ───────────────────────── */
  function scheduleShootingStar() {
    const el = $('#shootingStar');
    const wait = 7000 + Math.random() * 11000;
    setTimeout(() => {
      el.style.top = (6 + Math.random() * 30) + '%';
      el.style.left = (-14 + Math.random() * 10) + '%';
      el.classList.remove('go');
      void el.offsetWidth;
      el.classList.add('go');
      scheduleShootingStar();
    }, wait);
  }

  /* ─────────────────────────  PARALLAX  ───────────────────────── */
  (function parallax() {
    if (reduced) return;
    const hills = $('#hills'), stars = $('#stars'), moon = $('.moon');
    let tx = 0, ty = 0, cx = 0, cy = 0;
    window.addEventListener('pointermove', e => {
      tx = (e.clientX / window.innerWidth - 0.5);
      ty = (e.clientY / window.innerHeight - 0.5);
    }, { passive: true });

    (function loop() {
      cx += (tx - cx) * 0.05;
      cy += (ty - cy) * 0.05;
      hills.style.transform = `translate3d(${(-cx * 26).toFixed(2)}px, ${(-cy * 10).toFixed(2)}px, 0)`;
      stars.style.transform = `translate3d(${(-cx * 12).toFixed(2)}px, ${(-cy * 6).toFixed(2)}px, 0)`;
      if (moon) moon.style.transform = `translate3d(${(-cx * 18).toFixed(2)}px, ${(-cy * 9).toFixed(2)}px, 0)`;
      requestAnimationFrame(loop);
    })();
  })();

  /* ─────────────────────────  SPARKLES  ───────────────────────── */
  const SPARK_COLORS = ['#fff2b8', '#ffe08a', '#ffffff', '#bfe9ff', '#ffd0e6'];
  function burst(x, y, n) {
    const box = $('#sparkles');
    n = n || 14;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'spark';
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.6;
      const dist = 40 + Math.random() * 90;
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist - 26).toFixed(1) + 'px');
      s.style.setProperty('--dur', (0.7 + Math.random() * 0.6).toFixed(2) + 's');
      s.style.setProperty('--sc', SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0]);
      box.appendChild(s);
      setTimeout(() => s.remove(), 1500);
    }
  }

  function ring(x, y) {
    const r = document.createElement('i');
    r.className = 'ring-pop';
    r.style.left = x + 'px'; r.style.top = y + 'px';
    $('#sparkles').appendChild(r);
    setTimeout(() => r.remove(), 900);
  }

  /* ─────────────────────────  LYRICS  ───────────────────────── */
  let currentLyric = null, lyricHide = null;
  function retire(el) {
    if (!el) return;
    el.classList.remove('on');
    el.classList.add('out');
    setTimeout(() => el.remove(), 500);
    if (currentLyric === el) currentLyric = null;
  }

  window.addEventListener('xmas:lyric', e => {
    const box = $('#lyrics');
    const { text, dur } = e.detail;
    clearTimeout(lyricHide);
    retire(currentLyric);

    const el = document.createElement('span');
    el.className = 'lyric-line';
    el.textContent = text;
    box.appendChild(el);
    void el.offsetWidth;
    el.classList.add('on');
    currentLyric = el;

    lyricHide = setTimeout(() => retire(el), dur * 1000);
  });

  /* ─────────────────────────  COUNTERS  ───────────────────────── */
  let bells = 0;
  function countBell() {
    bells++;
    $('#bellsStat').textContent = '🔔 ' + bells + (bells === 1 ? ' bell rung' : ' bells rung');
  }

  /* ─────────────────────────  INTERACTIONS  ───────────────────────── */
  const PENTA = [76, 79, 81, 84, 86, 88];

  document.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('live')) return;
    burst(e.clientX, e.clientY, 9);
    if (window.XMAS && XMAS.running) XMAS.ding(PENTA[(Math.random() * PENTA.length) | 0], 0, 0.18, 1.3);
  });

  const tree = $('#tree');
  if (tree) tree.addEventListener('click', e => {
    e.stopPropagation();
    const wrap = $('#treeWrap');
    wrap.classList.remove('flash'); void wrap.offsetWidth; wrap.classList.add('flash');
    setTimeout(() => wrap.classList.remove('flash'), 2000);
    const r = tree.getBoundingClientRect();
    ring(r.left + r.width / 2, r.top + r.height * 0.42);
    burst(r.left + r.width / 2, r.top + r.height * 0.3, 22);
    if (window.XMAS && XMAS.running) XMAS.treeBell();
    countBell();
  });

  document.querySelectorAll('.gift').forEach(g => {
    g.addEventListener('click', e => {
      e.stopPropagation();
      g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop');
      const r = g.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 16);
      if (window.XMAS && XMAS.running) XMAS.giftPop();
      countBell();
    });
  });

  /* ─────────────────────────  CONTROLS  ───────────────────────── */
  const musicBtn = $('#musicBtn');
  musicBtn.addEventListener('click', () => {
    if (!window.XMAS || !XMAS.running) return;
    const on = XMAS.setMusic(!XMAS.musicOn);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.innerHTML = on ? '<span class="ico">🎵</span> Music' : '<span class="ico">🔇</span> Music off';
  });

  $('#snowBtn').addEventListener('click', () => setLevel(snow.level + 1));

  $('#sparkBtn').addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, 26);
    if (window.XMAS && XMAS.running) XMAS.sparkleChime();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'm' || e.key === 'M') musicBtn.click();
    if (e.key === 's' || e.key === 'S') $('#snowBtn').click();
  });

  /* ─────────────────────────  INTRO GATE  ───────────────────────── */
  $('#enterBtn').addEventListener('click', () => {
    if (window.XMAS) XMAS.start();
    document.body.classList.add('live');
    $('#intro').classList.add('hide');
    setTimeout(() => $('#intro').remove(), 1200);
    // a welcoming flourish
    setTimeout(() => {
      if (window.XMAS && XMAS.running) XMAS.sparkleChime();
      burst(window.innerWidth * 0.5, window.innerHeight * 0.45, 30);
    }, 700);
  });

  document.addEventListener('visibilitychange', () => {
    if (!window.XMAS || !XMAS.running) return;
    document.hidden ? XMAS.suspend() : XMAS.resume();
  });

  /* ─────────────────────────  MAIN LOOP  ───────────────────────── */
  function boot() {
    snow.ctx = snow.canvas.getContext('2d');
    snow.sprite = makeSprite();
    resizeSnow();
    setLevel(0);
    window.addEventListener('resize', () => { resizeSnow(); }, { passive: true });

    if (!reduced) scheduleShootingStar();

    let last = performance.now();
    (function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      drawSnow(dt, now / 1000);
      requestAnimationFrame(frame);
    })(last);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

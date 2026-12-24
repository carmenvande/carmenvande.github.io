/* ==========================================================================
   The Longest Night — engine: helpers, constants, scene data, glow sprites
   ========================================================================== */

(function () {
  "use strict";

  const LN = (window.LN = window.LN || {});

  /* ---- Timeline ---------------------------------------------------------- */

  const T = (LN.T = {
    WALK_END: 23.5,
    RAISE_START: 26.6,
    RAISE_END: 29.8,
    WINDOWS_START: 31.0,
    WINDOWS_END: 39.4,
    TREE_START: 43.6,
    TREE_END: 54.2,
    STAR_CHARGE: 54.8,
    STAR: 57.5,
    LANTERNS_START: 64.0,
    ENDING: 92.2,
    DURATION: 100.0,
    WALK_START_X: 690,
    WALK_END_X: 842,
    TREE_X: 1070,
    STAR_Y: 398,
    HORIZON: 655,
    WORLD_W: 1600,
    WORLD_BOTTOM: 1000,
  });

  LN.CHAPTERS = [
    { start: 0, num: "I", name: "The Quiet" },
    { start: 30.5, num: "II", name: "The Wonder" },
    { start: 57.5, num: "III", name: "The Wish" },
  ];

  /* ---- Math & colour helpers -------------------------------------------- */

  const clamp = (LN.clamp = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v)));
  const lerp = (LN.lerp = (a, b, t) => a + (b - a) * t);
  const smooth = (LN.smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  });
  const easeInOut = (LN.easeInOut = (t) => {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  });
  const easeOutCubic = (LN.easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3));
  LN.TAU = Math.PI * 2;

  LN.mulberry32 = function (a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  LN.hash = function (n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  LN.mix = (a, b, t) => [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
  LN.css = (c, a) => "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (a == null ? 1 : a) + ")";

  /* ---- Shape helpers ----------------------------------------------------- */

  LN.smoothLine = function (ctx, pts) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
    }
  };

  // Cubic Hermite evaluation of an ordered [[x,y],...] curve.
  LN.curveY = function (pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    const last = pts[pts.length - 1];
    if (x >= last[0]) return last[1];
    let i = 0;
    while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const dx = p2[0] - p1[0];
    const t = (x - p1[0]) / dx;
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]);
    const m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]);
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * p1[1] +
      (t3 - 2 * t2 + t) * dx * m1 +
      (-2 * t3 + 3 * t2) * p2[1] +
      (t3 - t2) * dx * m2
    );
  };

  LN.HILL = [
    [-160, 938], [0, 930], [150, 903], [340, 891], [520, 902], [660, 915],
    [760, 919], [842, 918], [930, 912], [1010, 905], [1070, 900], [1160, 896],
    [1280, 890], [1440, 884], [1600, 894], [1780, 906],
  ];
  LN.BACK_HILL = [
    [-140, 692], [80, 676], [260, 688], [430, 668], [600, 681], [780, 666],
    [960, 684], [1130, 670], [1310, 685], [1480, 668], [1700, 682],
  ];
  LN.TERRACE = [
    [-140, 726], [80, 704], [260, 714], [430, 702], [600, 716], [760, 706],
    [940, 722], [1120, 708], [1290, 716], [1450, 702], [1620, 714], [1780, 704],
  ];
  LN.hillY = (x) => LN.curveY(LN.HILL, x);

  /* ---- Glow sprites ------------------------------------------------------ */

  const GLOW_RGB = {
    gold: [255, 193, 98],
    warm: [255, 231, 192],
    white: [255, 249, 238],
    teal: [105, 244, 216],
    mint: [126, 255, 214],
    violet: [164, 132, 255],
    coral: [255, 112, 108],
    red: [255, 86, 92],
    window: [255, 182, 86],
    ice: [158, 205, 255],
    pink: [255, 140, 196],
    moon: [255, 234, 196],
    smoke: [196, 213, 240],
  };
  LN.GLOW_RGB = GLOW_RGB;

  function makeGlowSprite(rgb, size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",1)");
    grad.addColorStop(0.16, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.74)");
    grad.addColorStop(0.38, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.3)");
    grad.addColorStop(0.66, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.085)");
    grad.addColorStop(1, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makePuffSprite(size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(214,227,246,0.85)");
    grad.addColorStop(0.45, "rgba(190,208,238,0.38)");
    grad.addColorStop(1, "rgba(180,200,235,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  /* ---- FilmRenderer ------------------------------------------------------ */

  class FilmRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.reduced =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.w = 1;
      this.h = 1;
      this.dpr = 1;
      this.mode = "wide";
      this.baseScale = 1;
      this.baseZoom = 1;
      this.focusX = 800;
      this.focusY = 1000;
      this.snowScale = 1;
      this.pointer = { x: 0, y: 0 };
      this.ptr = { x: 0, y: 0 };
      this.time = 0;
      this.treeP = 0;
      this.windowsP = 0;
      this.starP = 0;
      this.aurora = 0;
      this.attract = true;
      this.ending = false;
      this.clock = 0;
      this._lastCam = null;

      this.sprites = this._createSprites();
      this.stars = this._buildStars();
      this.snow = this._buildSnow();
      this.motes = this._buildMotes();
      this.burst = this._buildBurst();
      this.houses = this._buildHouses();
      this.tree = this._buildTree();
      this.lanterns = [];

      this.resize();
      this._prevAmbientT = null;
    }

    resize() {
      const w = Math.max(280, window.innerWidth || 1280);
      const h = Math.max(360, window.innerHeight || 720);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);

      const aspect = w / h;
      if (aspect < 0.8) {
        this.mode = "phone";
        this.baseScale = w / 720;
        this.baseZoom = 1.12;
        this.focusX = 1060;
        this.focusY = 1000;
        this.snowScale = clamp(w / 390, 0.72, 1.15);
      } else if (aspect < 1.25) {
        this.mode = "compact";
        this.baseScale = Math.max(w / 1000, h / 1040);
        this.baseZoom = 1.04;
        this.focusX = 930;
        this.focusY = 1000;
        this.snowScale = clamp(Math.min(w, h) / 800, 0.75, 1.2);
      } else {
        this.mode = "wide";
        this.baseScale = Math.max(w / 1600, h / 900);
        this.baseZoom = 1;
        this.focusX = 800;
        this.focusY = 1000;
        this.snowScale = clamp(h / 900, 0.75, 1.35);
      }
      this.isPhone = this.mode === "phone";
    }

    setPointer(nx, ny) {
      this.pointer.x = clamp(nx, -1, 1);
      this.pointer.y = clamp(ny, -1, 1);
    }

    reset() {
      this.lanterns.length = 0;
      this._prevAmbientT = null;
      this.treeP = 0;
      this.windowsP = 0;
      this.starP = 0;
      this.aurora = 0;
      this.ptr.x = 0;
      this.ptr.y = 0;
    }

    _createSprites() {
      const sprites = {};
      Object.keys(GLOW_RGB).forEach((name) => {
        sprites[name] = makeGlowSprite(GLOW_RGB[name], 128);
      });
      sprites.puff = makePuffSprite(96);
      return sprites;
    }

    _glow(ctx, sprite, x, y, radius, alpha) {
      if (alpha <= 0.002 || radius <= 0) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(this.sprites[sprite], x - radius, y - radius, radius * 2, radius * 2);
      ctx.globalAlpha = 1;
    }

    _setWorld(ctx, cam, shiftPx) {
      const s = cam.scale;
      const fx = cam.focusX + (shiftPx || 0) / s;
      ctx.setTransform(
        s * this.dpr,
        0,
        0,
        s * this.dpr,
        this.dpr * (this.w / 2 - fx * s),
        this.dpr * (this.h - cam.focusY * s)
      );
    }

    screenToWorld(cssX, cssY) {
      const cam = this._lastCam || { scale: this.baseScale * this.baseZoom, focusX: this.focusX };
      return {
        x: (cssX - this.w / 2) / cam.scale + cam.focusX,
        y: (cssY - this.h) / cam.scale + cam.focusY,
      };
    }

    /* ---- Generated data -------------------------------------------------- */

    _buildStars() {
      const rng = LN.mulberry32(1207);
      const stars = [];
      for (let i = 0; i < 185; i++) {
        stars.push({
          x: rng(),
          y: 0.94 * Math.sqrt(rng()),
          r: 0.5 + Math.pow(rng(), 2.2) * 1.55,
          a: 0.32 + rng() * 0.6,
          phase: rng() * LN.TAU,
          speed: 0.45 + rng() * 1.7,
          warm: rng() > 0.78,
        });
      }
      const dust = [];
      for (let i = 0; i < 125; i++) {
        const u = rng();
        const spread = (rng() + rng() + rng() - 1.5) / 1.5;
        dust.push({
          x: clamp(u * 0.98 + 0.01, 0.01, 0.99),
          y: clamp(0.62 - u * 0.5 + spread * 0.11, 0.02, 0.92),
          r: 0.4 + rng() * 0.9,
          a: 0.1 + rng() * 0.28,
          phase: rng() * LN.TAU,
        });
      }
      return { stars, dust };
    }

    _buildSnow() {
      const rng = LN.mulberry32(2412);
      const flakes = [];
      for (let i = 0; i < 195; i++) {
        const depth = Math.pow(rng(), 1.25);
        const big = i >= 181;
        flakes.push({
          x: rng(),
          y: rng(),
          depth: big ? 1 : depth,
          r: big ? 4.2 + rng() * 2.8 : 0.65 + Math.pow(depth, 1.6) * 2.15,
          alpha: big ? 0.16 + rng() * 0.12 : 0.3 + depth * 0.52,
          speed: big ? 0.115 + rng() * 0.035 : 0.024 + depth * 0.07,
          drift: (rng() - 0.35) * 0.012,
          sway: 0.006 + depth * 0.022,
          swayFreq: 0.35 + rng() * 0.65,
          phase: rng() * LN.TAU,
          twinkle: 0.6 + rng() * 1.6,
          big,
        });
      }
      return flakes;
    }

    _buildMotes() {
      const rng = LN.mulberry32(555);
      const arr = [];
      for (let i = 0; i < 30; i++) {
        arr.push({
          x: 790 + rng() * 510,
          y: 430 + rng() * 470,
          phase: rng() * LN.TAU,
          speed: 0.32 + rng() * 0.55,
          drift: 8 + rng() * 18,
          size: 1 + rng() * 1.9,
          warm: rng() > 0.3,
        });
      }
      return arr;
    }

    _buildBurst() {
      const rng = LN.mulberry32(575);
      const arr = [];
      for (let i = 0; i < 42; i++) {
        arr.push({
          angle: rng() * LN.TAU,
          dist: 80 + rng() * 170,
          size: 5 + rng() * 11,
          delay: rng() * 0.28,
          kind: i % 4 === 0 ? "teal" : i % 5 === 0 ? "warm" : "gold",
          drag: 0.6 + rng() * 0.8,
        });
      }
      return arr;
    }

    _buildHouses() {
      const defs = [
        { x: 118, base: 808, w: 112, h: 64, roof: 42, smoke: true },
        { x: 264, base: 778, w: 90, h: 56, roof: 36, smoke: false },
        { x: 386, base: 800, w: 104, h: 60, roof: 40, smoke: true },
        { x: 516, base: 776, w: 84, h: 54, roof: 34, smoke: false },
        { x: 632, base: 794, w: 96, h: 58, roof: 38, smoke: true },
        { x: 724, base: 766, w: 66, h: 44, roof: 28, smoke: false },
        { x: 1298, base: 780, type: "church", w: 68, h: 56, towerH: 62, spireH: 58, smoke: false },
        { x: 1382, base: 808, w: 102, h: 60, roof: 38, smoke: true },
        { x: 1488, base: 782, w: 86, h: 54, roof: 34, smoke: false },
        { x: 1570, base: 804, w: 78, h: 52, roof: 32, smoke: true },
      ];
      const rng = LN.mulberry32(9081);
      const houses = defs.map((d, index) => {
        const o = Object.assign({ index, windows: [] }, d);
        if (o.type === "church") {
          const towerTop = o.base - o.h - o.towerH;
          o.windows.push({ dx: 0, dy: -o.h - o.towerH + 22, w: 11, h: 22, arch: true, th: 0 });
          o.windows.push({ dx: -22, dy: -o.h * 0.5, w: 9, h: 16, th: 0 });
          o.windows.push({ dx: 22, dy: -o.h * 0.5, w: 9, h: 16, th: 0 });
          o.towerTop = towerTop;
        } else {
          const ww = o.w >= 96 ? 15 : 13;
          const wh = o.w >= 96 ? 19 : 17;
          const dx = o.w >= 76 ? o.w * 0.225 : 0;
          o.windows.push({ dx: -dx, dy: -o.h * 0.55, w: ww, h: wh, th: 0 });
          if (dx > 0) o.windows.push({ dx: dx, dy: -o.h * 0.55, w: ww, h: wh, th: 0 });
          if (o.roof >= 34) {
            o.windows.push({ dx: 0, dy: -o.h - o.roof * 0.42, w: 8, h: 10, round: true, th: 0 });
            o.windows[o.windows.length - 1].dy = -o.h - o.roof * 0.36;
          }
        }
        return o;
      });

      const refs = [];
      houses.forEach((h) => h.windows.forEach((w, wi) => refs.push({ h, w })));
      for (let i = refs.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = refs[i];
        refs[i] = refs[j];
        refs[j] = tmp;
      }
      refs.forEach((ref, rank) => {
        ref.w.th = 0.015 + (rank / Math.max(1, refs.length - 1)) * 0.82;
      });
      return houses;
    }

    _buildTree() {
      const cx = T.TREE_X;
      const tiers = [
        { top: 414, bottom: 536, hw: 76 },
        { top: 474, bottom: 604, hw: 122 },
        { top: 542, bottom: 678, hw: 170 },
        { top: 614, bottom: 750, hw: 218 },
        { top: 688, bottom: 826, hw: 260 },
        { top: 758, bottom: 906, hw: 302 },
      ];
      const rng = LN.mulberry32(4312);
      const kinds = [
        { weight: 0.58, glow: "gold", core: "#fff4d4" },
        { weight: 0.13, glow: "coral", core: "#ffe2c8" },
        { weight: 0.1, glow: "red", core: "#ffd2cb" },
        { weight: 0.1, glow: "teal", core: "#d8fff7" },
        { weight: 0.09, glow: "violet", core: "#ede0ff" },
      ];
      const pickKind = () => {
        const r = rng();
        let acc = 0;
        for (let i = 0; i < kinds.length; i++) {
          acc += kinds[i].weight;
          if (r <= acc) return i;
        }
        return 0;
      };

      const lights = [];
      const ornaments = [];
      for (let ti = 0; ti < tiers.length; ti++) {
        const tier = tiers[ti];
        const H = tier.bottom - tier.top;
        const level = (5 - ti) / 6;
        [0.54, 0.79].forEach((rel, layerIndex) => {
          const baseY = tier.top + H * rel;
          const wAt = tier.hw * Math.pow(rel, 0.8) * (layerIndex === 0 ? 0.82 : 0.76);
          const sag = H * (layerIndex === 0 ? 0.085 : 0.075);
          const span = wAt * 1.72;
          const spacing = Math.max(15, 25 - ti * 1.2);
          const n = Math.max(3, Math.round(span / spacing));
          for (let i = 0; i <= n; i++) {
            const u = i / n;
            const lx = -wAt + u * span;
            const ly = baseY + sag * (1 - Math.pow((lx / wAt) * 0.97, 2));
            const kind = pickKind();
            lights.push({
              tier: ti,
              x: cx + lx,
              y: ly,
              kind,
              glow: kinds[kind].glow,
              core: kinds[kind].core,
              size: 2.1 + rng() * 1.65 + (i % 5 === 0 ? 0.5 : 0),
              th: Math.min(0.88, level * 0.79 + rng() * 0.085),
              phase: rng() * LN.TAU,
              speed: 1.5 + rng() * 2.9,
            });
          }
        });
        const count = 4 + (ti > 2 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const rel = 0.6 + rng() * 0.26;
          const baseY = tier.top + H * rel;
          const wAt = tier.hw * Math.pow(rel, 0.8) * 0.72;
          const lx = (rng() * 2 - 1) * wAt;
          const sag = H * 0.065;
          ornaments.push({
            tier: ti,
            x: cx + lx,
            y: baseY + sag * (1 - Math.pow((lx / Math.max(1, wAt)) * 0.9, 2)),
            r: 4 + rng() * 2.6 + (ti > 2 ? 0.8 : 0),
            kind: Math.floor(rng() * 4),
            th: Math.min(0.9, level * 0.8 + rng() * 0.08),
            phase: rng() * LN.TAU,
          });
        }
      }
      return { cx, tiers, lights, ornaments };
    }

    /* ---- Lanterns --------------------------------------------------------- */

    _spawnLantern(x, y, opts) {
      const r = opts || {};
      this.lanterns.push({
        x,
        y,
        vx: r.vx == null ? (Math.random() - 0.5) * 10 : r.vx,
        vy: r.vy == null ? 34 + Math.random() * 16 : r.vy,
        size: r.size == null ? 0.85 : r.size,
        age: 0,
        life: r.life == null ? 13.5 : r.life,
        phase: Math.random() * LN.TAU,
        hue: r.hue == null ? Math.random() : r.hue,
        strong: !!r.strong,
      });
    }

    spawnLanternAuto(index) {
      const h1 = LN.hash(index * 3.7 + 1.3);
      const h2 = LN.hash(index * 9.1 + 4.2);
      const h3 = LN.hash(index * 5.3 + 8.8);
      const xMin = this.mode === "phone" ? 770 : this.mode === "compact" ? 710 : 520;
      const xMax = this.mode === "phone" ? 1345 : this.mode === "compact" ? 1390 : 1460;
      const x = lerp(xMin, xMax, h1);
      const y = 782 + h2 * 92;
      this._spawnLantern(x, y, {
        vx: (h3 - 0.45) * 11,
        vy: 31 + h2 * 15,
        size: 0.68 + h3 * 0.46,
        life: 13.5 + h1 * 2.5,
        hue: h1,
      });
    }

    spawnLanternAtClient(clientX, clientY, strong) {
      const rect = this.canvas.getBoundingClientRect();
      const p = this.screenToWorld(clientX - rect.left, clientY - rect.top);
      const y = Math.min(p.y, 990);
      this._spawnLantern(p.x, y, {
        vx: (Math.random() - 0.5) * 14,
        vy: 42 + Math.random() * 14,
        size: 1.0 + Math.random() * 0.25,
        life: 13.5,
        hue: Math.random(),
        strong: !!strong,
      });
      const l = this.lanterns[this.lanterns.length - 1];
      l.age = 0.02;
    }

    _updateLanterns(dt) {
      for (let i = this.lanterns.length - 1; i >= 0; i--) {
        const l = this.lanterns[i];
        l.age += dt;
        l.x += (l.vx + Math.sin(l.age * 0.85 + l.phase) * 7.5) * dt;
        l.y -= l.vy * dt;
        if (l.age > l.life || l.y < -420) this.lanterns.splice(i, 1);
      }
    }
  }

  LN.FilmRenderer = FilmRenderer;
})();

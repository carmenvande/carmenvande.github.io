/* ==========================================================================
   The Longest Night — the tree, the star, the child & the wishing lanterns
   ========================================================================== */

(function () {
  "use strict";

  const LN = window.LN;
  const T = LN.T;
  const clamp = LN.clamp;
  const lerp = LN.lerp;
  const smooth = LN.smooth;
  const easeInOut = LN.easeInOut;
  const easeOutCubic = LN.easeOutCubic;
  const TAU = Math.PI * 2;
  const proto = LN.FilmRenderer.prototype;

  const ORNAMENTS = [
    { hi: "#ffe2d8", light: "#ff8176", mid: "#c93549", dark: "#62102a", glow: "red" },
    { hi: "#fff6d8", light: "#ffe08d", mid: "#e5a33d", dark: "#885016", glow: "gold" },
    { hi: "#ffffff", light: "#eaf2ff", mid: "#a9c3e5", dark: "#506b9b", glow: "ice" },
    { hi: "#e2fff9", light: "#80f3dd", mid: "#2fae9f", dark: "#10564e", glow: "teal" },
  ];

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  function starPath(ctx, R) {
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI) / 8 - Math.PI / 2;
      const rad = k % 2 === 0 ? (k % 4 === 0 ? R : R * 0.55) : R * 0.24;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  Object.assign(proto, {
    _childX(t) {
      const u = clamp(t / T.WALK_END);
      const e = u * u * (3 - 2 * u);
      return lerp(T.WALK_START_X, T.WALK_END_X, e);
    },

    _tierPath(ctx, cx, tier) {
      const top = tier.top;
      const bottom = tier.bottom;
      const hw = tier.hw;
      const H = bottom - top;
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.bezierCurveTo(cx + hw * 0.22, top + H * 0.26, cx + hw * 0.68, top + H * 0.62, cx + hw, bottom - 2);
      const swags = 4;
      for (let k = 0; k < swags; k++) {
        const x1 = cx + hw * (1 - (2 * k) / swags);
        const x2 = cx + hw * (1 - (2 * (k + 1)) / swags);
        const xm = (x1 + x2) / 2;
        const dip = k === 0 || k === swags - 1 ? 11 : 16 + (k % 2) * 3;
        const endY = k === swags - 1 ? bottom + 6 : bottom + 2 + (k % 2) * 4;
        ctx.quadraticCurveTo(xm, bottom + dip, x2, endY);
      }
      ctx.bezierCurveTo(cx - hw * 0.68, top + H * 0.62, cx - hw * 0.22, top + H * 0.26, cx, top);
      ctx.closePath();
    },

    _drawTree(ctx, st) {
      const cx = this.tree.cx;
      const p = st.treeP;
      const t = st.ambientT;
      const tiers = this.tree.tiers;

      // Tree shadow & trunk.
      ctx.save();
      ctx.fillStyle = "rgba(7,20,44,0.34)";
      ctx.beginPath();
      ctx.ellipse(cx + 6, 911, 250, 20, 0, 0, TAU);
      ctx.fill();
      const tg = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
      tg.addColorStop(0, "#3b2a25");
      tg.addColorStop(0.5, "#261b1c");
      tg.addColorStop(1, "#130f16");
      ctx.fillStyle = tg;
      rr(ctx, cx - 13, 866, 26, 52, 5);
      ctx.fill();
      ctx.restore();

      // Subtle dark halo behind the tree for depth.
      this._softBlob(ctx, cx, 672, 365, 300, [3, 12, 26], 0.24);

      for (let ti = 0; ti < tiers.length; ti++) {
        const tier = tiers[ti];
        const H = tier.bottom - tier.top;

        // Foliage body.
        this._tierPath(ctx, cx, tier);
        const fg = ctx.createLinearGradient(0, tier.top, 0, tier.bottom + 10);
        fg.addColorStop(0, "#061a29");
        fg.addColorStop(0.45, "#0a2e38");
        fg.addColorStop(1, "#11443f");
        ctx.fillStyle = fg;
        ctx.fill();

        // Needle fans, clipped to the bough.
        ctx.save();
        this._tierPath(ctx, cx, tier);
        ctx.clip();
        for (let side = -1; side <= 1; side += 2) {
          for (let j = 0; j < 7; j++) {
            const f = j / 6;
            const ex = cx + side * tier.hw * (0.12 + 0.92 * f);
            const ey = tier.top + H * (0.62 + 0.36 * f);
            ctx.beginPath();
            ctx.moveTo(cx + side * tier.hw * 0.03, tier.top + H * 0.07);
            ctx.quadraticCurveTo(
              cx + side * tier.hw * (0.24 + 0.44 * f),
              tier.top + H * (0.34 + 0.2 * f),
              ex,
              ey
            );
            ctx.strokeStyle = j % 2 === 0 ? "rgba(48,136,116,0.3)" : "rgba(2,12,22,0.42)";
            ctx.lineWidth = j % 2 === 0 ? 4.4 : 6.4;
            ctx.lineCap = "round";
            ctx.stroke();
          }
        }
        const topLight = ctx.createLinearGradient(0, tier.top, 0, tier.top + H * 0.55);
        topLight.addColorStop(0, "rgba(168,208,238,0.16)");
        topLight.addColorStop(1, "rgba(168,208,238,0)");
        ctx.fillStyle = topLight;
        ctx.fillRect(cx - tier.hw - 10, tier.top, tier.hw * 2 + 20, H * 0.58);
        ctx.restore();

        // Snow resting on the shoulders.
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        const snowOnSide = (side, alpha, width, lift) => {
          ctx.beginPath();
          ctx.moveTo(cx + side * 2, tier.top + 2);
          ctx.bezierCurveTo(
            cx + side * tier.hw * 0.22,
            tier.top + H * 0.26,
            cx + side * tier.hw * 0.68,
            tier.top + H * 0.62,
            cx + side * (tier.hw - 4),
            tier.bottom - 5 - lift
          );
          ctx.strokeStyle = alpha;
          ctx.lineWidth = width;
          ctx.stroke();
        };
        snowOnSide(-1, "rgba(201,223,249,0.58)", Math.min(6.6, 2.8 + tier.hw * 0.013), 0);
        snowOnSide(-1, "rgba(246,250,255,0.42)", 2, 0);
        snowOnSide(1, "rgba(183,212,245,0.3)", 3.2, 0);
        // A few snow dabs along the bottom swags.
        for (let k = 0; k < 4; k++) {
          const sx = cx + tier.hw * (0.8 - k * 0.4) * (k % 2 === 0 ? 1 : -1);
          if (sx > cx + tier.hw || sx < cx - tier.hw) continue;
          const sy = tier.bottom + 3 + (k % 2) * 3;
          ctx.strokeStyle = "rgba(201,224,250,0.26)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx - Math.min(26, tier.hw * 0.16), sy - 4);
          ctx.quadraticCurveTo(sx, sy + 5, sx + Math.min(26, tier.hw * 0.16), sy - 4);
          ctx.stroke();
        }
        ctx.restore();

        // Fairy lights and baubles on this tier.
        this._drawTreeTierDecor(ctx, ti, st);
        void t;
        void p;
      }

      // Warm aura around the tree.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      this._glow(ctx, "gold", cx, 668, 430, 0.105 * p + 0.045 * st.starP);
      this._glow(ctx, "warm", cx, 560, 230, 0.07 * p * p + 0.05 * st.starP);
      ctx.restore();
    },

    _drawTreeTierDecor(ctx, ti, st) {
      const p = st.treeP;
      const t = st.ambientT;
      const lights = this.tree.lights;
      const orns = this.tree.ornaments;

      // Lights.
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        if (l.tier !== ti) continue;
        const a = smooth(l.th, l.th + 0.075, p);
        if (a <= 0.008) continue;
        const tw = 0.68 + 0.32 * Math.sin(t * l.speed + l.phase);
        const ignite = 1 + 0.85 * Math.sin(Math.PI * a);
        const inten = Math.min(1.4, a * ignite) * (0.77 + 0.23 * tw);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        this._glow(ctx, l.glow, l.x, l.y, l.size * 7.4, 0.5 * inten);
        ctx.restore();
        ctx.globalAlpha = Math.min(1, 0.32 + 0.68 * inten);
        ctx.fillStyle = l.core;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.size * (0.72 + 0.28 * tw), 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Baubles.
      for (let i = 0; i < orns.length; i++) {
        const o = orns[i];
        if (o.tier !== ti) continue;
        const a = smooth(o.th, o.th + 0.075, p);
        if (a <= 0.008) continue;
        const k = ORNAMENTS[o.kind];
        const r = o.r * a * (1 + 0.22 * Math.sin(Math.PI * a));
        const gx = o.x + Math.sin(t * 0.9 + o.phase) * 0.8;
        const gy = o.y;
        ctx.save();
        ctx.strokeStyle = "rgba(212,228,248,0.38)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, gy - r - 7);
        ctx.lineTo(gx, gy - r);
        ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        this._glow(ctx, k.glow, gx, gy, r * 4.8, 0.24 * a);
        ctx.restore();
        const bg = ctx.createRadialGradient(gx - r * 0.34, gy - r * 0.4, r * 0.08, gx, gy, r * 1.05);
        bg.addColorStop(0, k.hi);
        bg.addColorStop(0.32, k.light);
        bg.addColorStop(0.72, k.mid);
        bg.addColorStop(1, k.dark);
        ctx.globalAlpha = a;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,224,162,0.9)";
        ctx.fillRect(gx - r * 0.22, gy - r - 2.6, r * 0.44, r * 0.3 + 1.4);
      }
    },

    _drawStarTopper(ctx, st) {
      const cx = this.tree.cx;
      const cy = T.STAR_Y;
      const p = st.starP;
      const charge = st.starCharge;
      const t = st.ambientT;

      if (p <= 0.001) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(0.05);
        starPath(ctx, 31);
        ctx.fillStyle = "rgba(8,28,43,0.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(176,208,240," + (0.26 + 0.32 * charge) + ")";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Snow on the upper points.
        ctx.strokeStyle = "rgba(226,239,255," + (0.3 + 0.25 * charge) + ")";
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-16, -10);
        ctx.lineTo(-22, -16);
        ctx.lineTo(-34, -12);
        ctx.stroke();
        ctx.restore();
        if (charge > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          this._glow(ctx, "gold", cx, cy, 70 + 130 * charge, 0.7 * charge * charge);
          this._glow(ctx, "warm", cx, cy, 28 + 42 * charge, 0.9 * charge * charge);
          ctx.restore();
        }
        return;
      }

      const pulse = 1 + 0.05 * Math.sin(t * 2.1) + 0.035 * Math.sin(t * 4.7 + 1);
      const open = easeOutCubic(clamp(p));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      this._glow(ctx, "gold", cx, cy, 310 * p * pulse, 0.42 * p);
      this._glow(ctx, "warm", cx, cy, 148 * p * pulse, 0.48 * p);
      this._glow(ctx, "white", cx, cy, 64 * p * pulse, 0.66 * p);
      ctx.translate(cx, cy);
      const flare = (len, width, rgb, alpha, angle) => {
        ctx.save();
        ctx.rotate(angle);
        const g = ctx.createLinearGradient(-len, 0, len, 0);
        g.addColorStop(0, LN.css(rgb, 0));
        g.addColorStop(0.5, LN.css(rgb, alpha));
        g.addColorStop(1, LN.css(rgb, 0));
        ctx.strokeStyle = g;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.restore();
      };
      flare(390 * p, 15 * p, [255, 224, 168], 0.36 * p, 0);
      flare(205 * p, 9 * p, [255, 244, 220], 0.3 * p, Math.PI / 2);
      flare(150 * p, 5 * p, [255, 220, 160], 0.22 * p, Math.PI / 4);
      flare(150 * p, 5 * p, [255, 220, 160], 0.22 * p, -Math.PI / 4);
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 0.33) * 0.07);
      const R = 32 + 8.5 * open + 2.2 * Math.sin(t * 2.2) * p;
      starPath(ctx, R);
      const sg = ctx.createRadialGradient(-R * 0.16, -R * 0.2, R * 0.04, 0, 0, R * 1.08);
      sg.addColorStop(0, "#ffffff");
      sg.addColorStop(0.32, "#fff7df");
      sg.addColorStop(0.7, "#ffd88e");
      sg.addColorStop(1, "#f2ae56");
      ctx.fillStyle = sg;
      ctx.shadowColor = "rgba(255,208,130,0.95)";
      ctx.shadowBlur = 26 * p;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.rotate(Math.PI / 4);
      starPath(ctx, R * 0.52);
      ctx.fillStyle = "rgba(255,247,224," + 0.86 * p + ")";
      ctx.fill();
      ctx.restore();

      // A tiny brightest point at the centre.
      ctx.save();
      ctx.fillStyle = "rgba(255,255,250,0.95)";
      ctx.beginPath();
      ctx.arc(cx, cy, 5 + 3 * p, 0, TAU);
      ctx.fill();
      ctx.restore();
    },

    _drawStarBurst(ctx, st) {
      if (st.attract) return;
      const age = st.t - T.STAR;
      if (age < 0 || age > 3.2) return;
      const cx = this.tree.cx;
      const cy = T.STAR_Y;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.burst.length; i++) {
        const b = this.burst[i];
        const a = age - b.delay;
        if (a < 0) continue;
        const travel = (1 - Math.exp(-a * 1.9)) * b.dist + a * 12;
        const x = cx + Math.cos(b.angle) * travel;
        const y = cy + Math.sin(b.angle) * travel * 0.86 + 22 * a * a;
        const fade = Math.pow(Math.max(0, 1 - age / 3.1), 2.1);
        const tw = 0.55 + 0.45 * Math.sin(a * 9 + b.angle * 6);
        const alpha = fade * tw;
        if (alpha <= 0.01) continue;
        const size = b.size * (0.7 + 0.55 * a);
        this._glow(ctx, b.kind, x, y, size * 2.6, 0.72 * alpha);
        ctx.fillStyle = "rgba(255,248,230," + Math.min(1, alpha * 1.1) + ")";
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + size * 0.08, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    },

    _drawMotes(ctx, st) {
      if (st.starP <= 0.01) return;
      const t = st.ambientT;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const u = (((t * m.speed * 0.12 + m.phase / TAU) % 1) + 1) % 1;
        const x = m.x + Math.sin(t * m.speed + m.phase) * 18;
        const y = m.y - u * 155;
        const alpha = Math.pow(Math.sin(Math.PI * u), 0.8) * (0.45 + 0.55 * Math.pow(Math.sin(t * 2.1 + m.phase), 2)) * st.starP;
        if (alpha <= 0.015) continue;
        this._glow(ctx, m.warm ? "gold" : "teal", x, y, m.size * 7.5, 0.45 * alpha);
        ctx.fillStyle = "rgba(255,247,226," + alpha + ")";
        ctx.beginPath();
        ctx.arc(x, y, m.size * 0.62, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    },

    _drawFootprints(ctx, st) {
      if (st.attract) return;
      const cx = this._childX(st.t);
      const endX = cx - 13;
      let n = 0;
      for (let x = T.WALK_START_X + 9; x < endX; x += 18, n++) {
        const side = n % 2 ? 1 : -1;
        const ox = x + side * 4.2;
        const oy = LN.hillY(ox) + 4.8;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(-0.1 + side * 0.08);
        ctx.fillStyle = "rgba(22,48,90,0.36)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.2, 2.6, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(230,241,255,0.34)";
        ctx.beginPath();
        ctx.ellipse(1.4, 1.5, 5.1, 1.3, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    },

    _drawChild(ctx, st) {
      const t = st.t;
      const amb = st.ambientT;
      const cx = this._childX(t);
      const u = clamp(t / T.WALK_END);
      const walking = !st.attract && u > 0.001 && u < 0.999;
      const phase = u * u * (3 - 2 * u) * TAU * 4;
      const raise = st.attract ? 0.12 : easeInOut(clamp((t - T.RAISE_START) / (T.RAISE_END - T.RAISE_START)));
      const hage = t - (T.STAR + 0.25);
      const hop = !st.attract && hage > 0 && hage < 0.85 ? Math.sin(clamp(hage / 0.85) * Math.PI) * 4.2 : 0;
      const bob = -(walking ? Math.abs(Math.sin(phase)) * 2.0 : 0) - hop;
      const feetY = LN.hillY(cx) + 1.5 + bob;

      const handX = lerp(17, 27, raise);
      const handY = lerp(-48, -66, raise);
      const lx = handX + 3.5;
      const ly = handY + 16;

      // Lantern light pooling on the snow and in the air.
      const flicker = 0.9 + 0.07 * Math.sin(amb * 6.7) + 0.04 * Math.sin(amb * 11.3 + 1.2);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      this._softBlob(ctx, cx + lx, feetY + 8, 150 + raise * 55, 38 + raise * 10, [255, 176, 82], (0.2 + 0.12 * raise) * flicker);
      this._glow(ctx, "gold", cx + lx, feetY + ly, 92 + 34 * raise, 0.3 * flicker);
      ctx.restore();

      ctx.save();
      ctx.translate(cx, feetY);

      // Shadow.
      ctx.fillStyle = "rgba(14,34,66,0.34)";
      ctx.beginPath();
      ctx.ellipse(4, 2.2, 27, 6.4, 0, 0, TAU);
      ctx.fill();

      // Legs & boots.
      const swing = walking ? Math.sin(phase) * 5.4 : 0;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#1a2942";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-5, -27);
      ctx.lineTo(-5 - swing, -6);
      ctx.moveTo(5, -27);
      ctx.lineTo(5 + swing, -6);
      ctx.stroke();
      ctx.fillStyle = "#142135";
      ctx.beginPath();
      ctx.ellipse(-6 - swing, -3.2, 7.4, 3.7, -0.08, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(6 + swing, -3.2, 7.4, 3.7, 0.08, 0, TAU);
      ctx.fill();

      // Scarf tail, trailing in the breeze.
      const wave = Math.sin(amb * 2.6) * 2.6 + Math.sin(amb * 4.1 + 1) * 1.2;
      const sg = ctx.createLinearGradient(-34, -70, -4, -58);
      sg.addColorStop(0, "#e9cfae");
      sg.addColorStop(1, "#fae9d1");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-6, -69);
      ctx.quadraticCurveTo(-18, -71 + wave * 0.5, -34, -62 + wave * 1.5);
      ctx.lineTo(-31.5, -55 + wave * 1.5);
      ctx.quadraticCurveTo(-17, -62 + wave * 0.6, -3, -61);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(198,76,70,0.62)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-25.5, -61.8 + wave * 1.2);
      ctx.lineTo(-24, -56.4 + wave * 1.25);
      ctx.stroke();

      // Red coat.
      ctx.beginPath();
      ctx.moveTo(-11, -67);
      ctx.bezierCurveTo(-15, -54, -20, -36, -22, -25);
      ctx.quadraticCurveTo(0, -19, 22, -25);
      ctx.bezierCurveTo(20, -36, 15, -54, 11, -67);
      ctx.quadraticCurveTo(0, -71, -11, -67);
      ctx.closePath();
      const cg = ctx.createLinearGradient(-22, -60, 22, -24);
      cg.addColorStop(0, "#7c1d2f");
      cg.addColorStop(0.45, "#c83846");
      cg.addColorStop(0.82, "#e75a54");
      cg.addColorStop(1, "#b53240");
      ctx.fillStyle = cg;
      ctx.fill();
      // Warm lantern rim-light on the coat's right side.
      ctx.strokeStyle = "rgba(255,198,140,0.42)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9.5, -63);
      ctx.bezierCurveTo(14, -51, 18, -39, 19.5, -28.5);
      ctx.stroke();
      // Snow dusting on the shoulders.
      ctx.strokeStyle = "rgba(255,236,220,0.5)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -66);
      ctx.quadraticCurveTo(-4, -69, 1, -67);
      ctx.stroke();
      // Buttons.
      ctx.fillStyle = "rgba(255,215,150,0.85)";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(3 + i * 1.6, -51 + i * 9.5, 1.5, 0, TAU);
        ctx.fill();
      }

      // Scarf wrap.
      rr(ctx, -12, -72, 24, 8.2, 4.1);
      ctx.fillStyle = "#f4dfc4";
      ctx.fill();
      ctx.fillStyle = "rgba(200,80,70,0.75)";
      ctx.fillRect(-7.5, -72, 3.2, 8.2);
      ctx.fillRect(2.5, -72, 3.2, 8.2);

      // Head.
      const hg = ctx.createRadialGradient(-1, -83, 1, 2, -80, 11);
      hg.addColorStop(0, "#fde0c2");
      hg.addColorStop(0.65, "#efc3a2");
      hg.addColorStop(1, "#d09b80");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(2, -80, 10, 0, TAU);
      ctx.fill();
      // Hair at the back.
      ctx.fillStyle = "#3b2521";
      ctx.beginPath();
      ctx.arc(-2.5, -80.5, 7.6, Math.PI * 0.52, Math.PI * 1.42);
      ctx.quadraticCurveTo(-6, -73.5, -1, -73.5);
      ctx.closePath();
      ctx.fill();
      // Cheek & eye.
      ctx.fillStyle = "rgba(232,120,110,0.46)";
      ctx.beginPath();
      ctx.arc(6.6, -77.2, 2.9, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#30201f";
      ctx.beginPath();
      ctx.arc(7.3, -81, 1.25, 0, TAU);
      ctx.fill();

      // Hat: cream brim, red cap, pompom.
      const hatG = ctx.createLinearGradient(-10, -98, 10, -84);
      hatG.addColorStop(0, "#ef625a");
      hatG.addColorStop(1, "#a5283a");
      ctx.fillStyle = hatG;
      ctx.beginPath();
      ctx.moveTo(-10.5, -87);
      ctx.bezierCurveTo(-9, -98.5, 9, -100, 12, -86.5);
      ctx.closePath();
      ctx.fill();
      rr(ctx, -12.5, -89.2, 26.5, 7.4, 3.7);
      ctx.fillStyle = "#f5e1c9";
      ctx.fill();
      const pomG = ctx.createRadialGradient(0, -101, 0.5, 2, -99, 6);
      pomG.addColorStop(0, "#fffaf0");
      pomG.addColorStop(1, "#e2c6a7");
      ctx.fillStyle = pomG;
      ctx.beginPath();
      ctx.arc(2, -99.5, 4.4, 0, TAU);
      ctx.fill();

      // Arm, mitten, lantern string.
      ctx.strokeStyle = "#b63241";
      ctx.lineWidth = 7.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(7, -60);
      ctx.quadraticCurveTo((7 + handX) * 0.55 + 1, lerp(-51, -66, raise), handX, handY);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,198,140,0.32)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9, -62);
      ctx.quadraticCurveTo((7 + handX) * 0.55 + 2, lerp(-53, -68, raise), handX + 1.5, handY - 2);
      ctx.stroke();
      ctx.fillStyle = "#f3dcbf";
      ctx.beginPath();
      ctx.arc(handX + 0.8, handY, 4.3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#3a2a22";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(handX + 2, handY + 3.6);
      ctx.lineTo(lx, ly - 11);
      ctx.stroke();

      // Lantern body.
      ctx.save();
      ctx.translate(lx, ly);
      ctx.fillStyle = "#42302a";
      ctx.beginPath();
      ctx.moveTo(-5.4, -9.2);
      ctx.lineTo(5.4, -9.2);
      ctx.lineTo(7.4, -6);
      ctx.lineTo(-7.4, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-1.6, -13, 3.2, 4.2);
      const glass = ctx.createLinearGradient(0, -5.5, 0, 8);
      glass.addColorStop(0, "#fffbe8");
      glass.addColorStop(0.5, "#ffe392");
      glass.addColorStop(1, "#ffb246");
      ctx.fillStyle = glass;
      rr(ctx, -5.2, -5.8, 10.4, 13.6, 2.1);
      ctx.fill();
      ctx.strokeStyle = "rgba(64,42,25,0.86)";
      ctx.lineWidth = 1.5;
      rr(ctx, -5.2, -5.8, 10.4, 13.6, 2.1);
      ctx.stroke();
      ctx.strokeStyle = "rgba(70,46,24,0.52)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -5.4);
      ctx.lineTo(0, 7.5);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,244,0.96)";
      ctx.beginPath();
      ctx.ellipse(0, 2.2, 1.5, 3.3, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#42302a";
      ctx.fillRect(-6.6, 7.6, 13.2, 3);
      ctx.fillRect(-5, 10.6, 10, 2);
      ctx.restore();

      ctx.restore();
    },

    _drawLanterns(ctx, st) {
      const list = this.lanterns;
      if (!list.length) return;
      for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const lifeFade = smooth(0, 0.7, l.age) * (1 - smooth(l.life - 2.8, l.life, l.age));
        const alpha = lifeFade * (l.strong ? 1 : 0.92);
        if (alpha <= 0.01) continue;
        const size = l.size;
        const x = l.x;
        const y = l.y;
        const flick = 0.88 + 0.12 * Math.sin(l.age * 7.1 + l.phase) * Math.sin(l.age * 3.3 + l.phase * 2);

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        this._glow(ctx, "gold", x, y, 82 * size, 0.42 * alpha * flick);
        this._glow(ctx, "warm", x, y, 36 * size, 0.42 * alpha * flick);
        ctx.restore();

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        // Hanging spark / string detail.
        ctx.strokeStyle = "rgba(255,214,150," + 0.4 * alpha + ")";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, 11);
        ctx.lineTo(Math.sin(l.age * 1.7 + l.phase) * 2, 17);
        ctx.stroke();
        // Paper body.
        ctx.beginPath();
        ctx.moveTo(-8, -10);
        ctx.lineTo(8, -10);
        ctx.lineTo(11, 7);
        ctx.lineTo(-11, 7);
        ctx.closePath();
        const lg = ctx.createLinearGradient(0, -10, 0, 8);
        lg.addColorStop(0, "rgba(255,247,216," + alpha + ")");
        lg.addColorStop(0.5, "rgba(255,205,118," + alpha + ")");
        lg.addColorStop(1, "rgba(255,146,66," + alpha + ")");
        ctx.fillStyle = lg;
        ctx.fill();
        ctx.strokeStyle = "rgba(150,76,28," + 0.3 * alpha + ")";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-3.4, -10);
        ctx.lineTo(-4.6, 7);
        ctx.moveTo(3.4, -10);
        ctx.lineTo(4.6, 7);
        ctx.stroke();
        // Caps.
        ctx.fillStyle = "rgba(72,42,25," + 0.86 * alpha + ")";
        ctx.fillRect(-6.2, -12.2, 12.4, 2.6);
        ctx.fillRect(-9, 6.8, 18, 2.6);
        // Flame.
        ctx.fillStyle = "rgba(255,255,240," + 0.92 * alpha + ")";
        ctx.beginPath();
        ctx.ellipse(0, -0.5, 2.3, 4.2, 0, 0, TAU);
        ctx.fill();
        ctx.restore();

        // Tiny embers beneath the user's own lanterns.
        if (l.strong) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let k = 0; k < 3; k++) {
            const ey = y + size * (17 + k * 8 + ((l.age * 16 + k * 5) % 12));
            const ex = x + Math.sin(l.age * 2.2 + k * 1.9) * 5 * size;
            this._glow(ctx, "gold", ex, ey, 6 * size, 0.36 * alpha * (1 - k / 4));
          }
          ctx.restore();
        }
      }
    },
  });
})();

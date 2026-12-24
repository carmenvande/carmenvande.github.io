/* ==========================================================================
   The Longest Night — sky, aurora, moon, shooting stars & snow
   ========================================================================== */

(function () {
  "use strict";

  const LN = window.LN;
  const T = LN.T;
  const clamp = LN.clamp;
  const lerp = LN.lerp;
  const smooth = LN.smooth;
  const easeInOut = LN.easeInOut;
  const TAU = Math.PI * 2;
  const proto = LN.FilmRenderer.prototype;

  Object.assign(proto, {
    /* Camera zoom story: a slow push in, a reveal at the star, a long exhale. */
    _camera(t) {
      let rel = 1;
      if (!this.attract) {
        if (t < 56) rel = 1 + 0.035 * easeInOut(clamp(t / 56));
        else if (t < 66) rel = 1.035 - 0.063 * easeInOut(clamp((t - 56) / 10));
        else rel = 0.972 + 0.022 * easeInOut(clamp((t - 66) / 34));
      }
      let fx = this.focusX;
      if (this.mode === "phone" && !this.attract) {
        // On a narrow screen the camera walks with the child, then settles on the tree.
        fx = lerp(860, 1046, easeInOut(clamp(t / 31)));
      }
      const scale = this.baseScale * this.baseZoom * rel;
      return {
        scale,
        focusX: fx,
        focusY: this.focusY,
        horizonY: this.h - (T.WORLD_BOTTOM - T.HORIZON) * scale,
        rel,
      };
    },

    _skyBlob(ctx, x, y, rx, ry, rgb, alpha) {
      if (alpha <= 0.003) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + alpha + ")");
      g.addColorStop(0.45, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + alpha * 0.48 + ")");
      g.addColorStop(1, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    },

    _drawSky(ctx, cam, st) {
      const w = this.w;
      const h = this.h;
      const hy = cam.horizonY;
      const n = st.nightP;
      const t = st.ambientT;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const top = LN.mix([11, 28, 66], [2, 6, 19], n);
      const mid = LN.mix([30, 58, 108], [7, 22, 54], n);
      const horizon = LN.mix([104, 99, 146], [18, 46, 86], n);
      const low = LN.mix([78, 82, 128], [10, 28, 58], n);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, LN.css(top));
      g.addColorStop(clamp((hy * 0.56) / h, 0, 0.9), LN.css(mid));
      g.addColorStop(clamp(hy / h, 0, 0.995), LN.css(horizon));
      g.addColorStop(1, LN.css(low));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Soft colour veils in the sky.
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      this._skyBlob(ctx, w * 0.73, hy * 0.2, w * 0.5, hy * 0.36, [122, 86, 255], 0.1 + 0.075 * n + 0.11 * st.aurora);
      this._skyBlob(ctx, w * 0.26, hy * 0.44, w * 0.44, hy * 0.32, [60, 190, 210], 0.055 + 0.045 * n + 0.09 * st.aurora);
      this._skyBlob(ctx, w * 0.36, hy * 1.02, w * 0.58, hy * 0.32, [255, 154, 108], 0.2 * (1 - n) + 0.03);
      this._skyBlob(ctx, w * 0.52, hy * 1.0, w * 0.38, hy * 0.27, [255, 198, 124], 0.12 * st.starP + 0.05 * st.treeP);

      // Halo of the tree star rising into the sky.
      if (st.starP > 0.005) {
        const sx = (T.TREE_X - cam.focusX) * cam.scale + w / 2;
        const sy = (T.STAR_Y - cam.focusY) * cam.scale + h;
        this._skyBlob(ctx, sx, sy, Math.min(w, h) * 0.62, Math.min(w, h) * 0.62, [255, 190, 96], 0.13 * st.starP);
      }
      ctx.restore();

      // Stars & milky dust.
      const vis = 0.42 + 0.58 * smooth(0.02, 0.95, n);
      const dust = this.stars.dust;
      ctx.fillStyle = "#dfeaff";
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const sy = d.y * hy;
        if (sy > hy * 1.01) continue;
        const a = d.a * vis * (0.7 + 0.3 * Math.sin(t * 0.9 + d.phase));
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(d.x * w, sy, d.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const stars = this.stars.stars;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sy = s.y * hy;
        if (sy > hy * 1.01) continue;
        const tw = 0.56 + 0.44 * Math.sin(t * s.speed + s.phase);
        const a = s.a * (0.45 + 0.55 * tw) * vis;
        if (a <= 0.008) continue;
        ctx.fillStyle = s.warm ? "rgba(255,236,204," + a + ")" : "rgba(225,238,255," + a + ")";
        ctx.beginPath();
        ctx.arc(s.x * w, sy, s.r, 0, TAU);
        ctx.fill();
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (s.r < 1.42) continue;
        const sy = s.y * hy;
        if (sy > hy * 0.99) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        this._glow(ctx, s.warm ? "warm" : "white", s.x * w, sy, s.r * (7 + 4 * tw), 0.34 * tw * vis);
      }
      ctx.restore();

      if (st.aurora > 0.002) this._drawAurora(ctx, hy, st.aurora, t);
      this._drawMoon(ctx, hy, t, n);
      this._drawShootingStars(ctx, cam, st);
    },

    _drawAurora(ctx, horizonY, amount, t) {
      if (amount <= 0.002) return;
      const w = this.w;
      const hh = horizonY;
      // Paint the curtains into a half-resolution buffer, then blur them onto the sky.
      // This keeps the aurora soft and painterly instead of hard-edged.
      const cw = Math.max(2, Math.ceil(w / 2));
      const ch = Math.max(2, Math.ceil(hh / 2));
      if (!this._aurora) this._aurora = document.createElement("canvas");
      const oc = this._aurora;
      if (oc.width !== cw || oc.height !== ch) {
        oc.width = cw;
        oc.height = ch;
      }
      const a = oc.getContext("2d");
      a.setTransform(1, 0, 0, 1, 0, 0);
      a.clearRect(0, 0, cw, ch);
      a.globalCompositeOperation = "lighter";
      a.setTransform(0.5, 0, 0, 0.5, 0, 0);

      const ribbons = [
        { base: 0.082, amp: 0.03, len: 0.42, c1: [96, 255, 214], c2: [56, 118, 255], f: 1.05, sp: 0.1, ph: 0.3, alpha: 0.9, rays: 46 },
        { base: 0.048, amp: 0.024, len: 0.32, c1: [176, 134, 255], c2: [255, 112, 184], f: 1.42, sp: -0.08, ph: 1.8, alpha: 0.62, rays: 38 },
        { base: 0.155, amp: 0.024, len: 0.3, c1: [112, 232, 255], c2: [100, 255, 194], f: 0.86, sp: 0.066, ph: 3.6, alpha: 0.56, rays: 40 },
        { base: 0.02, amp: 0.018, len: 0.23, c1: [255, 152, 214], c2: [136, 124, 255], f: 1.62, sp: -0.055, ph: 5.1, alpha: 0.42, rays: 32 },
      ];
      const waveY = (rb, u) => {
        const x01 = (u - 0.5) * 1.25; // ribbons drift slightly past both edges
        return (
          hh * rb.base +
          Math.sin(x01 * TAU * rb.f + t * rb.sp + rb.ph) * hh * rb.amp +
          Math.sin(x01 * 7.4 * rb.f - t * rb.sp * 0.6 + rb.ph * 1.9) * hh * rb.amp * 0.34
        );
      };
      const edgeFade = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * clamp(u, 0, 1))), 0.55);

      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r];
        const amp = hh * rb.amp;
        const len = hh * rb.len;
        const yBase = waveY(rb, 0.5) - amp * 2 - len * 0.2;
        const yEnd = yBase + len + amp * 5;
        const grad = a.createLinearGradient(0, yBase, 0, yEnd);
        const mid = LN.mix(rb.c1, rb.c2, 0.5);
        grad.addColorStop(0, LN.css(rb.c1, 0));
        grad.addColorStop(0.14, LN.css(rb.c1, 0.36));
        grad.addColorStop(0.38, LN.css(mid, 0.47));
        grad.addColorStop(0.66, LN.css(rb.c2, 0.21));
        grad.addColorStop(0.9, LN.css(rb.c2, 0.06));
        grad.addColorStop(1, LN.css(rb.c2, 0));
        a.fillStyle = grad;

        // The continuous curtain band, built from many soft slices that follow the wave.
        const step = 10;
        const totalW = w + 160;
        for (let x = -80; x < w + 80; x += step) {
          const u = (x + 80) / totalW;
          const yy = waveY(rb, u);
          const sway = 0.72 + 0.28 * Math.sin(u * 9.3 + rb.ph + t * 0.11);
          const fade = edgeFade(u);
          const al = rb.alpha * sway * fade;
          if (al <= 0.01) continue;
          a.globalAlpha = al;
          a.fillRect(x, yy - amp * 0.9, step + 1.2, len * (0.9 + 0.14 * Math.sin(u * 5.2 + rb.ph)));
        }

        // Brighter folds, like the vertical rays inside a real aurora.
        const n = rb.rays;
        const rayW = (totalW / n) * 2.5;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          const x = -80 + u * totalW - rayW / 2;
          const yy = waveY(rb, u);
          const streak = Math.sin(i * 1.31 + Math.sin(i * 0.37 + t * 0.06 + rb.ph) * 2.1 + rb.ph * 0.7);
          const fold = Math.pow(0.5 + 0.5 * streak, 2.2);
          const pulse = 0.8 + 0.2 * Math.sin(t * 0.23 + i * 0.6 + rb.ph);
          const al = rb.alpha * edgeFade(u) * (0.18 + 0.82 * fold) * pulse;
          if (al <= 0.02) continue;
          const rl = len * (0.55 + 0.32 * Math.sin(u * 6.4 * rb.f + rb.ph + t * 0.05));
          a.globalAlpha = al * 0.8;
          a.fillRect(x, yy - amp * 1.5, rayW, rl);
        }
      }
      a.globalAlpha = 1;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = clamp(amount, 0, 1);
      const blur = "blur(7px)";
      const canBlur = typeof ctx.filter === "string";
      if (canBlur) ctx.filter = blur;
      ctx.drawImage(oc, 0, 0, w, hh);
      if (canBlur) ctx.filter = "none";
      ctx.restore();
    },

    _drawMoon(ctx, horizonY, t, nightP) {
      const w = this.w;
      const h = this.h;
      let r;
      let mx;
      let my;
      if (this.mode === "phone") {
        r = clamp(w * 0.098, 28, 42);
        mx = w * 0.225;
        my = horizonY * 0.185;
      } else if (this.mode === "compact") {
        r = clamp(h * 0.05, 30, 48);
        mx = w * 0.205;
        my = horizonY * 0.245;
      } else {
        r = clamp(h * 0.054, 30, 62);
        mx = w * 0.16;
        my = horizonY * 0.245;
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      this._glow(ctx, "moon", mx, my, r * 9.5, 0.32 + 0.08 * nightP);
      this._glow(ctx, "warm", mx, my, r * 3.4, 0.22);
      ctx.restore();

      const g = ctx.createRadialGradient(mx - r * 0.34, my - r * 0.36, r * 0.08, mx, my, r * 1.05);
      g.addColorStop(0, "#fffaf0");
      g.addColorStop(0.52, "#f6ead2");
      g.addColorStop(1, "#d8c6a6");
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#b8a88d";
      const craters = [
        [-0.28, -0.12, 0.2, 0.16],
        [0.2, 0.22, 0.24, 0.2],
        [0.1, -0.34, 0.12, 0.1],
        [-0.1, 0.42, 0.14, 0.11],
        [0.42, -0.1, 0.09, 0.08],
      ];
      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        ctx.beginPath();
        ctx.ellipse(mx + c[0] * r, my + c[1] * r, c[2] * r, c[3] * r, 0.4, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(255,245,224,0.36)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, r + 0.8, 0, TAU);
      ctx.stroke();
      ctx.restore();
      void t;
    },

    _drawShootingStars(ctx, cam, st) {
      if (st.attract) return;
      const t = st.t;
      const first = 57.9;
      if (t < first) return;
      const period = 6.4;
      const k = Math.floor((t - first) / period);
      const local = t - (first + k * period);
      const dur = 1.08;
      if (local > dur) return;
      if (k % 4 === 2) return;
      const seed = k * 17.31 + 3.7;
      const p = local / dur;
      const w = this.w;
      const hy = cam.horizonY;
      const x0 = w * (0.22 + 0.52 * LN.hash(seed));
      const y0 = hy * (0.07 + 0.21 * LN.hash(seed + 2.3));
      const dx = w * 0.25;
      const dy = hy * 0.16;
      const hx = x0 + dx * p;
      const hyy = y0 + dy * p;
      const tx = hx - dx * 0.42;
      const ty = hyy - dy * 0.42;
      const fade = Math.pow(Math.sin(Math.PI * p), 0.65);
      const g = ctx.createLinearGradient(tx, ty, hx, hyy);
      g.addColorStop(0, "rgba(205,230,255,0)");
      g.addColorStop(0.65, "rgba(222,238,255," + 0.5 * fade + ")");
      g.addColorStop(1, "rgba(255,248,228," + 0.96 * fade + ")");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hyy);
      ctx.stroke();
      this._glow(ctx, "white", hx, hyy, 24, 0.85 * fade);
      this._glow(ctx, "ice", hx, hyy, 60, 0.28 * fade);
      ctx.restore();
    },

    _drawSnow(ctx, t) {
      const w = this.w;
      const h = this.h;
      const ss = this.snowScale;
      const speed = this.reduced ? 0.45 : 1;
      const count = this.mode === "phone" ? Math.floor(this.snow.length * 0.72) : this.snow.length;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const flakes = this.snow;
      ctx.save();
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!f.big && i >= count) continue;
        const yy = ((((f.y + t * f.speed * speed) % 1.18) + 1.18) % 1.18) - 0.09;
        const xx =
          ((((f.x + Math.sin(t * f.swayFreq * speed + f.phase) * f.sway + t * f.drift * speed) % 1.1) + 1.1) % 1.1) - 0.05;
        const px = xx * w;
        const py = yy * h;
        const r = f.r * ss;
        if (f.big) {
          ctx.globalCompositeOperation = "lighter";
          this._glow(ctx, "white", px, py, r * 3.4, f.alpha * 1.25);
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = "rgba(255,250,243," + f.alpha * 0.55 + ")";
          ctx.beginPath();
          ctx.arc(px, py, r * 0.52, 0, TAU);
          ctx.fill();
        } else {
          const tw = 0.82 + 0.18 * Math.sin(t * f.twinkle + f.phase);
          ctx.fillStyle = "rgba(243,248,255," + Math.min(1, f.alpha * tw) + ")";
          ctx.beginPath();
          ctx.arc(px, py, r, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    },

    // Aurora reflection on the snow + the warm flash when the star wakes.
    _drawScreenAtmosphere(ctx, cam, st) {
      const w = this.w;
      const h = this.h;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (st.aurora > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const g = ctx.createLinearGradient(0, cam.horizonY * 0.7, 0, h);
        g.addColorStop(0, "rgba(110,235,220,0)");
        g.addColorStop(0.55, "rgba(110,235,220," + 0.055 * st.aurora + ")");
        g.addColorStop(1, "rgba(160,130,255," + 0.035 * st.aurora + ")");
        ctx.fillStyle = g;
        ctx.fillRect(0, cam.horizonY * 0.7, w, h - cam.horizonY * 0.7);
        ctx.restore();
      }
      if (st.attract) return;
      const age = st.t - T.STAR;
      if (age < -0.2 || age > 2.6) return;
      let flash;
      if (age < 0.2) flash = smooth(-0.2, 0.2, age);
      else flash = Math.exp(-(age - 0.2) * 2.75);
      if (flash <= 0.008) return;
      const sx = (T.TREE_X - cam.focusX) * cam.scale + w / 2;
      const sy = (T.STAR_Y - cam.focusY) * cam.scale + h;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = "rgba(255,241,214," + 0.2 * flash + ")";
      ctx.fillRect(0, 0, w, h);
      const rad = Math.max(w, h) * 0.85;
      const g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
      g2.addColorStop(0, "rgba(255,246,224," + 0.58 * flash + ")");
      g2.addColorStop(0.22, "rgba(255,220,152," + 0.28 * flash + ")");
      g2.addColorStop(0.55, "rgba(255,190,110," + 0.085 * flash + ")");
      g2.addColorStop(1, "rgba(255,190,110,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  });
})();

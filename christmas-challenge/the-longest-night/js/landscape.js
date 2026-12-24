/* ==========================================================================
   The Longest Night — the landscape: mountains, hills, village, snowfield
   ========================================================================== */

(function () {
  "use strict";

  const LN = window.LN;
  const T = LN.T;
  const clamp = LN.clamp;
  const smooth = LN.smooth;
  const TAU = Math.PI * 2;
  const proto = LN.FilmRenderer.prototype;

  const FAR_RIDGE = [
    [-180, 722], [34, 668], [162, 612], [288, 652], [400, 546], [512, 622],
    [602, 586], [716, 642], [806, 600], [914, 650], [1016, 566], [1118, 628],
    [1210, 592], [1312, 650], [1424, 576], [1524, 632], [1700, 598], [1840, 642],
  ];
  const FAR_CAPS = [
    [400, 547, 86, 58], [1016, 567, 92, 58], [1424, 577, 96, 60], [162, 613, 68, 42],
    [602, 587, 62, 38], [1210, 593, 74, 44], [1524, 633, 76, 42], [806, 601, 52, 32],
    [34, 669, 42, 22],
  ];
  const NEAR_RIDGE = [
    [-180, 756], [60, 722], [224, 678], [360, 714], [560, 680], [720, 710],
    [880, 684], [1060, 716], [1220, 688], [1390, 714], [1570, 680], [1840, 708],
  ];
  const NEAR_CAPS = [[224, 679, 76, 42], [560, 681, 62, 30], [1570, 681, 80, 44], [880, 685, 54, 28]];

  Object.assign(proto, {
    _softBlob(ctx, x, y, rx, ry, rgb, alpha) {
      if (alpha <= 0.002) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, LN.css(rgb, alpha));
      g.addColorStop(0.55, LN.css(rgb, alpha * 0.5));
      g.addColorStop(1, LN.css(rgb, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    },

    _drawPeakCap(ctx, px, py, w, d, alpha) {
      ctx.save();
      ctx.fillStyle = "rgba(205,224,250," + alpha + ")";
      ctx.beginPath();
      ctx.moveTo(px, py + 2);
      ctx.lineTo(px + w * 0.47, py + d);
      ctx.lineTo(px + w * 0.19, py + d * 0.58);
      ctx.lineTo(px + w * 0.04, py + d * 0.84);
      ctx.lineTo(px - w * 0.12, py + d * 0.5);
      ctx.lineTo(px - w * 0.3, py + d * 0.74);
      ctx.lineTo(px - w * 0.5, py + d);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(228,240,255," + alpha * 0.95 + ")";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px - 1, py + 4);
      ctx.lineTo(px - w * 0.5, py + d);
      ctx.stroke();
      ctx.restore();
    },

    _drawFar(ctx) {
      // Farthest, hazy range.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-180, 1500);
      ctx.lineTo(FAR_RIDGE[0][0], FAR_RIDGE[0][1]);
      for (let i = 1; i < FAR_RIDGE.length; i++) ctx.lineTo(FAR_RIDGE[i][0], FAR_RIDGE[i][1]);
      ctx.lineTo(1840, 1500);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 520, 0, 860);
      g.addColorStop(0, "#3b5d95");
      g.addColorStop(0.42, "#254577");
      g.addColorStop(1, "#152c54");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      // Moonlit left faces.
      const lefts = [[400, 547, 130], [1016, 567, 130], [1424, 577, 130], [162, 613, 90], [602, 587, 85], [806, 601, 72]];
      for (let i = 0; i < lefts.length; i++) {
        const p = lefts[i];
        const lg = ctx.createLinearGradient(p[0] - p[2] * 0.5, p[1], p[0] - p[2] * 0.5, p[1] + p[2]);
        lg.addColorStop(0, "rgba(132,172,226,0.28)");
        lg.addColorStop(1, "rgba(60,96,148,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(p[0] - p[2] * 0.85, p[1] + p[2] * 0.95);
        ctx.lineTo(p[0] - p[2] * 0.15, p[1] + p[2] * 0.86);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      FAR_CAPS.forEach((c) => this._drawPeakCap(ctx, c[0], c[1], c[2], c[3], 0.3));

      // Nearer range, darker and richer.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-180, 1500);
      ctx.lineTo(NEAR_RIDGE[0][0], NEAR_RIDGE[0][1]);
      for (let i = 1; i < NEAR_RIDGE.length; i++) ctx.lineTo(NEAR_RIDGE[i][0], NEAR_RIDGE[i][1]);
      ctx.lineTo(1840, 1500);
      ctx.closePath();
      const g2 = ctx.createLinearGradient(0, 660, 0, 900);
      g2.addColorStop(0, "#264270");
      g2.addColorStop(0.5, "#1a335d");
      g2.addColorStop(1, "#10244a");
      ctx.fillStyle = g2;
      ctx.fill();
      ctx.restore();
      NEAR_CAPS.forEach((c) => this._drawPeakCap(ctx, c[0], c[1], c[2], c[3], 0.2));

      // Soft mist at the foot of the ranges.
      ctx.save();
      const haze = ctx.createLinearGradient(0, 660, 0, 770);
      haze.addColorStop(0, "rgba(125,160,210,0)");
      haze.addColorStop(0.6, "rgba(125,160,210,0.11)");
      haze.addColorStop(1, "rgba(125,160,210,0)");
      ctx.fillStyle = haze;
      ctx.fillRect(-400, 640, 2400, 160);
      ctx.restore();
    },

    _drawPine(ctx, x, baseY, height, fill, snow) {
      const w = height * 0.46;
      ctx.save();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x, baseY - height);
      ctx.lineTo(x + w * 0.46, baseY - height * 0.62);
      ctx.lineTo(x + w * 0.19, baseY - height * 0.62);
      ctx.lineTo(x + w * 0.7, baseY - height * 0.28);
      ctx.lineTo(x + w * 0.34, baseY - height * 0.28);
      ctx.lineTo(x + w, baseY);
      ctx.lineTo(x - w, baseY);
      ctx.lineTo(x - w * 0.34, baseY - height * 0.28);
      ctx.lineTo(x - w * 0.7, baseY - height * 0.28);
      ctx.lineTo(x - w * 0.19, baseY - height * 0.62);
      ctx.lineTo(x - w * 0.46, baseY - height * 0.62);
      ctx.closePath();
      ctx.fill();
      if (snow) {
        ctx.strokeStyle = "rgba(202,225,250,0.5)";
        ctx.lineWidth = Math.max(1.1, height * 0.045);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, baseY - height + 2);
        ctx.lineTo(x - w * 0.43, baseY - height * 0.63);
        ctx.moveTo(x, baseY - height + 2);
        ctx.lineTo(x + w * 0.34, baseY - height * 0.74);
        ctx.moveTo(x - w * 0.18, baseY - height * 0.63);
        ctx.lineTo(x - w * 0.62, baseY - height * 0.3);
        ctx.stroke();
      }
      ctx.restore();
    },

    _drawBackHill(ctx, st) {
      const t = st.ambientT;
      ctx.save();
      ctx.beginPath();
      LN.smoothLine(ctx, LN.BACK_HILL);
      ctx.lineTo(1820, 1500);
      ctx.lineTo(-180, 1500);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 650, 0, 800);
      g.addColorStop(0, "#5578ad");
      g.addColorStop(0.5, "#6d8fc0");
      g.addColorStop(1, "#88a7d2");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      this._softBlob(ctx, 190, 700, 300, 30, [224, 238, 255], 0.26);
      this._softBlob(ctx, 860, 710, 360, 34, [26, 54, 102], 0.2);
      this._softBlob(ctx, 1350, 696, 320, 30, [224, 238, 255], 0.22);
      this._softBlob(ctx, 520, 736, 280, 28, [224, 238, 255], 0.13);
      ctx.restore();
      ctx.strokeStyle = "rgba(220,236,255,0.36)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      LN.smoothLine(ctx, LN.BACK_HILL);
      ctx.stroke();
      ctx.restore();
      void t;
    },

    _drawTerracePath(ctx) {
      ctx.beginPath();
      LN.smoothLine(ctx, LN.TERRACE);
      ctx.lineTo(1820, 1500);
      ctx.lineTo(-180, 1500);
      ctx.closePath();
    },

    _drawVillage(ctx, cam, st) {
      const t = st.ambientT;

      // Pines peeking over the far edge of the terrace.
      for (let i = 0; i < 38; i++) {
        const x = -30 + LN.hash(i * 3.13 + 1.1) * 1680;
        const h = 34 + LN.hash(i * 7.71 + 2.4) * 36;
        const baseY = LN.curveY(LN.TERRACE, x) - 5;
        this._drawPine(ctx, x, baseY, h, i % 3 === 0 ? "#1a3d66" : "#15345b", true);
      }

      // The snowy terrace the village rests on.
      ctx.save();
      this._drawTerracePath(ctx);
      const g = ctx.createLinearGradient(0, 700, 0, 940);
      g.addColorStop(0, "#7192c4");
      g.addColorStop(0.34, "#88a6d1");
      g.addColorStop(0.72, "#a3bddd");
      g.addColorStop(1, "#b9cfea");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      this._softBlob(ctx, 260, 760, 320, 32, [236, 244, 255], 0.22);
      this._softBlob(ctx, 880, 766, 380, 34, [26, 54, 102], 0.14);
      this._softBlob(ctx, 1400, 760, 330, 34, [236, 244, 255], 0.2);
      this._softBlob(ctx, 610, 846, 420, 34, [26, 54, 102], 0.13);
      this._softBlob(ctx, 1210, 866, 380, 32, [236, 244, 255], 0.16);
      this._softBlob(ctx, 120, 880, 320, 34, [24, 50, 98], 0.12);
      // Faint meandering path from the village toward the hill.
      ctx.strokeStyle = "rgba(228,240,255,0.24)";
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(800, 796);
      ctx.bezierCurveTo(850, 840, 760, 858, 842, 900);
      ctx.stroke();
      ctx.strokeStyle = "rgba(42,72,120,0.12)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(790, 798);
      ctx.bezierCurveTo(840, 840, 750, 858, 830, 900);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = "rgba(224,238,255,0.36)";
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      LN.smoothLine(ctx, LN.TERRACE);
      ctx.stroke();
      ctx.restore();

      // Sort back-to-front so nearer cottages overlap farther ones.
      const sorted = this.houses.slice().sort((a, b) => a.base - b.base);
      for (let i = 0; i < sorted.length; i++) {
        const h = sorted[i];
        if (h.type === "church") this._drawChurch(ctx, h, st);
        else this._drawHouse(ctx, h, st);
      }

      // Warm pools of window light on the snow.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.houses.length; i++) {
        const h = this.houses[i];
        let lit = 0;
        for (let j = 0; j < h.windows.length; j++) lit += smooth(h.windows[j].th, h.windows[j].th + 0.07, st.windowsP);
        lit /= h.windows.length;
        if (lit > 0.01) {
          const flicker = 0.92 + 0.08 * Math.sin(t * 1.7 + i * 2.1);
          this._glow(ctx, "window", h.x, h.base + 13, h.w * 1.12, 0.085 * lit * flicker);
        }
      }
      ctx.restore();
    },

    _traceWindow(ctx, win, cx, cy) {
      const rw = win.w;
      const rh = win.h;
      ctx.beginPath();
      if (win.round) {
        ctx.arc(cx, cy, rw * 0.5, 0, TAU);
      } else if (win.arch) {
        ctx.moveTo(cx - rw / 2, cy + rh / 2);
        ctx.lineTo(cx - rw / 2, cy - rh * 0.12);
        ctx.arc(cx, cy - rh * 0.12, rw / 2, Math.PI, 0);
        ctx.lineTo(cx + rw / 2, cy + rh / 2);
        ctx.closePath();
      } else {
        ctx.rect(cx - rw / 2, cy - rh / 2, rw, rh);
      }
    },

    _drawWindow(ctx, win, cx, cy, lit, st, seed) {
      const rw = win.w;
      const rh = win.h;
      if (lit > 0.008) {
        const flicker = 0.9 + 0.1 * Math.sin(st.ambientT * 2.6 + seed * 3.17);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        this._glow(ctx, "window", cx, cy, 8 + rw * 1.12, 0.34 * lit * flicker);
        ctx.restore();
      }
      const top = LN.mix([16, 35, 68], [255, 243, 200], lit);
      const bot = LN.mix([8, 20, 44], [255, 176, 76], lit);
      const g = ctx.createLinearGradient(0, cy - rh / 2, 0, cy + rh / 2);
      g.addColorStop(0, LN.css(top));
      g.addColorStop(1, LN.css(bot));
      this._traceWindow(ctx, win, cx, cy);
      ctx.fillStyle = g;
      ctx.fill();
      if (lit > 0.02) {
        // A bright candle-like core in the lower half of the pane.
        ctx.save();
        this._traceWindow(ctx, win, cx, cy);
        ctx.clip();
        const cg = ctx.createRadialGradient(cx, cy + rh * 0.12, 0, cx, cy + rh * 0.12, rw * 0.8);
        cg.addColorStop(0, "rgba(255,252,232," + 0.55 * lit + ")");
        cg.addColorStop(1, "rgba(255,220,140,0)");
        ctx.fillStyle = cg;
        ctx.fillRect(cx - rw, cy - rh, rw * 2, rh * 2);
        ctx.restore();
      }
      const frame = LN.mix([118, 148, 196], [74, 44, 24], lit);
      this._traceWindow(ctx, win, cx, cy);
      ctx.strokeStyle = LN.css(frame, 0.78);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (!win.round) {
        ctx.strokeStyle = LN.css(frame, 0.6);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(cx, cy - rh / 2 + 1);
        ctx.lineTo(cx, cy + rh / 2 - 1);
        ctx.moveTo(cx - rw / 2 + 1, cy);
        ctx.lineTo(cx + rw / 2 - 1, cy);
        ctx.stroke();
      }
      if (!win.arch) {
        ctx.fillStyle = "rgba(214,231,251,0.92)";
        const sw = win.round ? rw + 5 : rw + 7;
        const sy = cy + rh / 2 - (win.round ? rw * 0.28 : 1.8);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(cx - sw / 2, sy, sw, 3.4, 1.7);
        else ctx.rect(cx - sw / 2, sy, sw, 3.4);
        ctx.fill();
      }
    },

    _drawHouse(ctx, h, st) {
      const x = h.x;
      const base = h.base;
      const w = h.w;
      const hh = h.h;
      const roof = h.roof;
      const top = base - hh;
      const ridgeY = top - roof;
      const t = st.ambientT;

      // Shadow on the snow.
      ctx.fillStyle = "rgba(10,24,52,0.3)";
      ctx.beginPath();
      ctx.ellipse(x + 8, base + 5, w * 0.62, 9, 0, 0, TAU);
      ctx.fill();

      // Wall.
      const wg = ctx.createLinearGradient(0, top, 0, base);
      wg.addColorStop(0, "#223f6b");
      wg.addColorStop(0.55, "#1a3259");
      wg.addColorStop(1, "#122746");
      ctx.fillStyle = wg;
      ctx.fillRect(x - w / 2, top, w, hh);
      ctx.fillStyle = "rgba(8,20,43,0.34)";
      ctx.fillRect(x - w / 2, base - 6, w, 6);
      ctx.strokeStyle = "rgba(150,185,235,0.12)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 1, top + hh * 0.34);
      ctx.lineTo(x + w / 2 - 1, top + hh * 0.34);
      ctx.stroke();

      // Snowy roof.
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 9, top + 3);
      ctx.lineTo(x, ridgeY);
      ctx.lineTo(x + w / 2 + 9, top + 3);
      ctx.closePath();
      const rg = ctx.createLinearGradient(0, ridgeY, 0, top + 5);
      rg.addColorStop(0, "#eef5ff");
      rg.addColorStop(0.55, "#c9dcf5");
      rg.addColorStop(1, "#a3c0e5");
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(14,34,66,0.85)";
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = "rgba(252,253,255,0.62)";
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 3, top + 1.4);
      ctx.lineTo(x, ridgeY - 3);
      ctx.stroke();

      // Chimney, resting on the right roof slope.
      const chx = x + w * 0.25;
      const roofAtCh = ridgeY + (top + 3 - ridgeY) * ((chx - x) / (w / 2 + 9));
      const chTop = roofAtCh - 23;
      const cg = ctx.createLinearGradient(0, chTop, 0, roofAtCh + 8);
      cg.addColorStop(0, "#2a3d60");
      cg.addColorStop(1, "#182b4a");
      ctx.fillStyle = cg;
      ctx.fillRect(chx - 6.5, chTop, 13, 34);
      ctx.fillStyle = "#dbe8fb";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(chx - 8.5, chTop - 4.5, 17, 6, 3);
      else ctx.rect(chx - 8.5, chTop - 4.5, 17, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(26,50,88,0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chx - 6.5, chTop + 9);
      ctx.lineTo(chx + 6.5, chTop + 9);
      ctx.moveTo(chx - 6.5, chTop + 17);
      ctx.lineTo(chx + 6.5, chTop + 17);
      ctx.stroke();

      // Windows.
      let sumLit = 0;
      for (let i = 0; i < h.windows.length; i++) {
        const win = h.windows[i];
        const lit = smooth(win.th, win.th + 0.07, st.windowsP);
        sumLit += lit;
        this._drawWindow(ctx, win, x + win.dx, base + win.dy, lit, st, h.index * 7 + i * 2.3);
      }
      const avgLit = sumLit / h.windows.length;

      // Door & wreath.
      const dw = Math.max(15, w * 0.18);
      const dh = Math.max(24, hh * 0.5);
      const dTop = base - dh;
      ctx.beginPath();
      ctx.moveTo(x - dw / 2, base);
      ctx.lineTo(x - dw / 2, dTop + dw / 2);
      ctx.arc(x, dTop + dw / 2, dw / 2, Math.PI, 0);
      ctx.lineTo(x + dw / 2, base);
      ctx.closePath();
      const dg = ctx.createLinearGradient(0, dTop, 0, base);
      dg.addColorStop(0, "#2b2230");
      dg.addColorStop(1, "#191622");
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.strokeStyle = avgLit > 0.2 ? "rgba(255,206,134,0.36)" : "rgba(140,172,216,0.26)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,208,130,0.86)";
      ctx.beginPath();
      ctx.arc(x + dw * 0.25, base - dh * 0.44, 1.5, 0, TAU);
      ctx.fill();

      // Wreath.
      const wrY = dTop + dh * 0.36;
      const wrR = Math.min(6.2, dw * 0.34);
      ctx.save();
      ctx.strokeStyle = "#2a6a4f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, wrY, wrR, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "rgba(126,206,160,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, wrY, wrR + 0.9, Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
      ctx.fillStyle = "#e25a58";
      ctx.beginPath();
      ctx.arc(x, wrY + wrR, 1.8, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Snow drift nestling the base.
      ctx.fillStyle = "rgba(196,217,243,0.96)";
      ctx.beginPath();
      ctx.ellipse(x + 2, base + 5, w * 0.61, 8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(242,248,255,0.5)";
      ctx.beginPath();
      ctx.ellipse(x - w * 0.05, base + 1.5, w * 0.42, 2.6, 0, 0, TAU);
      ctx.fill();

      // Warm light spilling onto the snow in front.
      if (avgLit > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        this._glow(ctx, "window", x, base + 9, w * 1.0, 0.08 * avgLit);
        ctx.restore();
      }

      // Chimney smoke.
      if (h.smoke) {
        const sy = chTop - 5;
        for (let k = 0; k < 6; k++) {
          const phase = (t * 0.075 + k / 6 + h.index * 0.163) % 1;
          const px = chx + phase * 34 + Math.sin(phase * 5.5 + k * 1.9 + h.index) * (5 + phase * 13);
          const py = sy - phase * 92;
          const size = 7 + phase * 19;
          const alpha = Math.sin(Math.min(1, phase * 5) * Math.PI * 0.5) * Math.pow(1 - phase, 1.25) * 0.3;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.drawImage(this.sprites.puff, px - size, py - size, size * 2, size * 2);
          ctx.restore();
        }
      }
    },

    _drawChurch(ctx, h, st) {
      const x = h.x;
      const base = h.base;
      const w = h.w;
      const hh = h.h;
      const top = base - hh;
      const towerW = 30;
      const towerTop = base - hh - h.towerH;
      const tipY = towerTop - h.spireH;

      // Shadow.
      ctx.fillStyle = "rgba(10,24,52,0.3)";
      ctx.beginPath();
      ctx.ellipse(x + 8, base + 5, w * 0.66, 9, 0, 0, TAU);
      ctx.fill();

      // Nave.
      const wg = ctx.createLinearGradient(0, top, 0, base);
      wg.addColorStop(0, "#223f6b");
      wg.addColorStop(0.55, "#1a3259");
      wg.addColorStop(1, "#112545");
      ctx.fillStyle = wg;
      ctx.fillRect(x - w / 2, top, w, hh);
      ctx.fillStyle = "rgba(8,20,43,0.34)";
      ctx.fillRect(x - w / 2, base - 6, w, 6);

      // Nave roof.
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 8, top + 3);
      ctx.lineTo(x, top - 27);
      ctx.lineTo(x + w / 2 + 8, top + 3);
      ctx.closePath();
      const rg = ctx.createLinearGradient(0, top - 27, 0, top + 5);
      rg.addColorStop(0, "#eef5ff");
      rg.addColorStop(0.55, "#c9dcf5");
      rg.addColorStop(1, "#a3c0e5");
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(14,34,66,0.85)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Tower.
      const twg = ctx.createLinearGradient(0, towerTop, 0, base);
      twg.addColorStop(0, "#2a4a79");
      twg.addColorStop(0.5, "#1d385f");
      twg.addColorStop(1, "#122746");
      ctx.fillStyle = twg;
      ctx.fillRect(x - towerW / 2, towerTop, towerW, base - towerTop + 2);
      ctx.strokeStyle = "rgba(150,185,235,0.16)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - towerW / 2 + 2, towerTop + 14);
      ctx.lineTo(x + towerW / 2 - 2, towerTop + 14);
      ctx.moveTo(x - towerW / 2 + 2, base - 10);
      ctx.lineTo(x + towerW / 2 - 2, base - 10);
      ctx.stroke();

      // Spire.
      ctx.beginPath();
      ctx.moveTo(x - towerW / 2 - 4, towerTop + 2);
      ctx.lineTo(x, tipY);
      ctx.lineTo(x + towerW / 2 + 4, towerTop + 2);
      ctx.closePath();
      const sg = ctx.createLinearGradient(0, tipY, 0, towerTop + 4);
      sg.addColorStop(0, "#f0f6ff");
      sg.addColorStop(0.55, "#c8dbf5");
      sg.addColorStop(1, "#9fbde3");
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = "rgba(14,34,66,0.85)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Snow ledge on the tower.
      ctx.fillStyle = "#dce9fb";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - towerW / 2 - 4, towerTop - 2, towerW + 8, 5.5, 2.7);
      else ctx.rect(x - towerW / 2 - 4, towerTop - 2, towerW + 8, 5.5);
      ctx.fill();

      // Little cross catching the light.
      ctx.save();
      ctx.strokeStyle = "#ffe7b5";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(255,205,126,0.6)";
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(x, tipY - 8);
      ctx.lineTo(x, tipY + 3);
      ctx.moveTo(x - 4.5, tipY - 3.5);
      ctx.lineTo(x + 4.5, tipY - 3.5);
      ctx.stroke();
      ctx.restore();

      // Arched door at the tower base.
      const dw = 14;
      const dh = 23;
      const dTop = base - dh;
      ctx.beginPath();
      ctx.moveTo(x - dw / 2, base + 1);
      ctx.lineTo(x - dw / 2, dTop + dw / 2);
      ctx.arc(x, dTop + dw / 2, dw / 2, Math.PI, 0);
      ctx.lineTo(x + dw / 2, base + 1);
      ctx.closePath();
      ctx.fillStyle = "#1c1724";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,206,134,0.3)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Windows.
      let sum = 0;
      for (let i = 0; i < h.windows.length; i++) {
        const win = h.windows[i];
        const lit = smooth(win.th, win.th + 0.07, st.windowsP);
        sum += lit;
        this._drawWindow(ctx, win, x + win.dx, base + win.dy, lit, st, h.index * 9 + i * 3.1);
      }
      const avg = sum / h.windows.length;

      // Snow drift.
      ctx.fillStyle = "rgba(196,217,243,0.96)";
      ctx.beginPath();
      ctx.ellipse(x + 1, base + 5, w * 0.68, 8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(242,248,255,0.5)";
      ctx.beginPath();
      ctx.ellipse(x - 4, base + 1.5, w * 0.45, 2.6, 0, 0, TAU);
      ctx.fill();

      if (avg > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        this._glow(ctx, "window", x, base + 9, w * 1.15, 0.078 * avg);
        ctx.restore();
      }
    },

    _drawForegroundHill(ctx, cam, st) {
      const t = st.ambientT;
      const trace = () => {
        ctx.beginPath();
        LN.smoothLine(ctx, LN.HILL);
        ctx.lineTo(1820, 1520);
        ctx.lineTo(-180, 1520);
        ctx.closePath();
      };
      ctx.save();
      trace();
      const g = ctx.createLinearGradient(0, 878, 0, 1080);
      g.addColorStop(0, "#c4d8f0");
      g.addColorStop(0.065, "#a1bfe3");
      g.addColorStop(0.3, "#87a8d4");
      g.addColorStop(0.68, "#698bbd");
      g.addColorStop(1, "#4d6fa2");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      this._softBlob(ctx, 285, 930, 280, 26, [232, 243, 255], 0.24);
      this._softBlob(ctx, 600, 974, 260, 32, [18, 40, 82], 0.2);
      this._softBlob(ctx, 874, 940, 200, 15, [236, 245, 255], 0.22);
      this._softBlob(ctx, 1190, 966, 310, 32, [18, 40, 82], 0.18);
      this._softBlob(ctx, 1480, 905, 190, 16, [230, 242, 255], 0.2);
      this._softBlob(ctx, 1010, 1010, 240, 26, [232, 243, 255], 0.1);

      // Warm light from the star and tree spilling across the hill.
      if (st.treeP > 0.01) {
        this._softBlob(ctx, T.TREE_X - 20, 925, 430, 64, [255, 196, 110], 0.15 * st.treeP + 0.08 * st.starP);
      }
      // Glints in the snow.
      const glintBoost = 0.45 + 0.55 * st.starP;
      for (let i = 0; i < 46; i++) {
        const gx = -30 + LN.hash(i * 2.93 + 0.7) * 1680;
        const gy = LN.hillY(gx) + 10 + LN.hash(i * 6.71 + 3.3) * 82;
        const tw = 0.5 + 0.5 * Math.sin(t * (1.1 + LN.hash(i * 1.7) * 1.8) + i * 2.3);
        const a = (0.18 + 0.55 * tw) * glintBoost * (0.5 + 0.5 * LN.hash(i * 9.1));
        if (a < 0.03) continue;
        const r = 0.8 + LN.hash(i * 4.4) * 1.3;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(238,246,255," + a + ")";
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, TAU);
        ctx.fill();
        if (i % 5 === 0) {
          ctx.strokeStyle = "rgba(238,246,255," + a * 0.7 + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx - r * 3.5, gy);
          ctx.lineTo(gx + r * 3.5, gy);
          ctx.moveTo(gx, gy - r * 3.5);
          ctx.lineTo(gx, gy + r * 3.5);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();

      // Bright ridge line.
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(240,247,255,0.62)";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      LN.smoothLine(ctx, LN.HILL);
      ctx.stroke();
      ctx.strokeStyle = "rgba(34,62,108,0.3)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      LN.smoothLine(ctx, LN.HILL.map((p) => [p[0], p[1] + 5]));
      ctx.stroke();
      ctx.restore();

      // Dark framing pines in the near corners.
      if (this.mode === "wide") {
        this._drawPine(ctx, 26, 1045, 168, "#0b2836", true);
        this._drawPine(ctx, 78, 1052, 118, "#0d2c3a", true);
        this._drawPine(ctx, 1638, 1048, 190, "#0b2836", true);
        this._drawPine(ctx, 1578, 1052, 126, "#0d2c3a", true);
      } else if (this.mode === "compact") {
        this._drawPine(ctx, 470, 1048, 170, "#0b2836", true);
        this._drawPine(ctx, 1400, 1050, 160, "#0b2836", true);
      }
    },
  });
})();

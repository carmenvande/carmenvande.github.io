/* ==========================================================================
   The Longest Night — frame orchestration
   ========================================================================== */

(function () {
  "use strict";

  const LN = window.LN;
  const T = LN.T;
  const clamp = LN.clamp;
  const smooth = LN.smooth;
  const proto = LN.FilmRenderer.prototype;

  Object.assign(proto, {
    _computeState(t, ambientT, opts) {
      const attract = !!opts.attract;
      const tt = attract ? 0 : t;
      return {
        t: tt,
        ambientT,
        attract,
        ending: !!opts.ending,
        paused: !!opts.paused,
        nightP: attract ? 0.2 : clamp(0.14 + 0.86 * smooth(3, 56, tt), 0, 1),
        windowsP: attract ? 0 : clamp((tt - T.WINDOWS_START) / (T.WINDOWS_END - T.WINDOWS_START), 0, 1),
        treeP: attract ? 0 : clamp((tt - T.TREE_START) / (T.TREE_END - T.TREE_START), 0, 1),
        starCharge: attract ? 0 : clamp((tt - T.STAR_CHARGE) / (T.STAR - T.STAR_CHARGE), 0, 1),
        starP: attract ? 0 : smooth(T.STAR - 0.03, T.STAR + 0.9, tt),
        aurora: attract ? 0 : smooth(T.STAR - 0.15, T.STAR + 6.8, tt),
      };
    },

    draw(storyT, ambientT, opts) {
      opts = opts || {};
      const dt = this._prevAmbientT == null ? 0 : clamp(ambientT - this._prevAmbientT, 0, 0.06);
      this._prevAmbientT = ambientT;
      this.attract = !!opts.attract;
      this.ending = !!opts.ending;
      this.time = storyT;

      const ease = this.reduced ? 0 : 1 - Math.exp(-dt * 2.6);
      this.ptr.x += (this.pointer.x - this.ptr.x) * ease;
      this.ptr.y += (this.pointer.y - this.ptr.y) * ease;
      if (this.mode === "phone") {
        this.ptr.x *= 0.35;
        this.ptr.y *= 0.35;
      }

      const st = this._computeState(storyT, ambientT, opts);
      this.treeP = st.treeP;
      this.windowsP = st.windowsP;
      this.starP = st.starP;
      this.aurora = st.aurora;
      const cam = this._camera(st.t);
      this._lastCam = cam;
      const ctx = this.ctx;

      if (dt > 0) this._updateLanterns(dt);

      // 1 — Sky, stars, moon, aurora, shooting stars (screen space).
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._drawSky(ctx, cam, st);

      // 2 — Far mountains.
      this._setWorld(ctx, cam, this.ptr.x * 4);
      this._drawFar(ctx);

      // 3 — Back hill.
      this._setWorld(ctx, cam, this.ptr.x * 8);
      this._drawBackHill(ctx, st);

      // 4 — Village terrace, pines, houses, church, smoke.
      this._setWorld(ctx, cam, this.ptr.x * 12);
      this._drawVillage(ctx, cam, st);

      // 5 — Snowfield, tree, star, child, lanterns, motes.
      this._setWorld(ctx, cam, this.ptr.x * 18);
      this._drawForegroundHill(ctx, cam, st);
      this._drawTree(ctx, st);
      this._drawStarTopper(ctx, st);
      this._drawStarBurst(ctx, st);
      this._drawFootprints(ctx, st);
      this._drawChild(ctx, st);
      this._drawLanterns(ctx, st);
      this._drawMotes(ctx, st);

      // 6 — Screen-space light wash, flash, falling snow.
      this._drawScreenAtmosphere(ctx, cam, st);
      this._drawSnow(ctx, ambientT);
    },
  });
})();

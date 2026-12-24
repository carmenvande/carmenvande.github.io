/* ==========================================================================
   The Longest Night — application: clock, narration, controls, sound & light
   ========================================================================== */

(function () {
  "use strict";

  const LN = window.LN;
  const AudioEngine = window.LongestNightAudio;
  const $ = (id) => document.getElementById(id);

  const exp = $("experience");
  const canvas = $("scene");
  const progressBar = $("progressBar");
  const soundBtn = $("soundBtn");
  const pauseBtn = $("pauseBtn");
  const chapterNum = $("chapterNum");
  const chapterName = $("chapterName");
  const storyLines = $("storyLines");
  const lanternHint = $("lanternHint");
  const intro = $("intro");
  const beginBtn = $("beginBtn");
  const silentBtn = $("silentBtn");
  const ending = $("ending");
  const replayBtn = $("replayBtn");
  const toast = $("toast");
  const srStatus = $("srStatus");

  if (!LN || !LN.FilmRenderer || !AudioEngine || !exp || !canvas) {
    if (srStatus) srStatus.textContent = "This film could not load in this browser.";
    return;
  }

  const T = LN.T;
  const CHAPTERS = LN.CHAPTERS;
  const clamp = LN.clamp;

  /* ---- Narration --------------------------------------------------------- */

  const LINES = [
    { start: 1.2, end: 8.6, html: "On the <em>longest night</em> of the year, the world falls quiet beneath the snow." },
    { start: 9.8, end: 17.8, html: "And someone small carries one brave little flame into the dark." },
    { start: 19.0, end: 26.3, html: "One wish goes with her: <em>let the sleeping village wake.</em>" },
    { start: 30.2, end: 35.8, html: "And one by one, the windows <em>remember.</em>" },
    { start: 36.6, end: 43.2, html: "One light becomes a hundred. A hundred become a <em>home.</em>" },
    { start: 44.6, end: 52.4, html: "Then the old tree remembers how to <em>shine.</em>" },
    { start: 58.6, end: 64.8, html: "And the dark is not empty <em>anymore.</em>" },
    { start: 66.0, end: 72.8, html: "So tonight, wherever you are —" },
    { start: 74.0, end: 81.0, html: "may you be <em>warm,</em> may you be <em>loved,</em>" },
    { start: 82.0, end: 89.8, html: "and may every light you give find its way <em>back to you.</em>" },
  ];

  /* ---- DOM helpers ------------------------------------------------------- */

  function buildLine(html, index) {
    const p = document.createElement("p");
    p.className = "line";
    p.dataset.index = String(index);
    const tpl = document.createElement("div");
    tpl.innerHTML = html;
    let wi = 0;
    const appendWords = (text, parent) => {
      const parts = text.split(/(\s+)/);
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          parent.appendChild(document.createTextNode(" "));
        } else {
          const span = document.createElement("span");
          span.className = "w";
          span.style.setProperty("--i", String(wi++));
          span.textContent = part;
          parent.appendChild(span);
        }
      }
    };
    const nodes = Array.prototype.slice.call(tpl.childNodes);
    for (let n = 0; n < nodes.length; n++) {
      const node = nodes[n];
      if (node.nodeType === 3) {
        appendWords(node.textContent, p);
      } else if (node.nodeName === "EM") {
        const em = document.createElement("em");
        appendWords(node.textContent, em);
        p.appendChild(em);
      } else {
        p.appendChild(node.cloneNode(true));
      }
    }
    return p;
  }

  const lineEls = LINES.map((line, i) => {
    const el = buildLine(line.html, i);
    storyLines.appendChild(el);
    return el;
  });
  const linePlain = LINES.map((line) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = line.html;
    return (tmp.textContent || "").replace(/\s+/g, " ").trim();
  });

  /* ---- State ------------------------------------------------------------- */

  let renderer = null;
  try {
    renderer = new LN.FilmRenderer(canvas);
  } catch (err) {
    if (srStatus) srStatus.textContent = "This film needs a browser with canvas support.";
    return;
  }

  let state = "idle"; // idle | playing | ending
  let startToken = 0;
  let clockReady = false;
  let paused = false;
  let autoPausedByVisibility = false;
  let pausedAt = 0; // story seconds captured when paused
  let startPerf = 0; // performance.now() at which story time is zero
  let ambientT = 0;
  let lastFrame = performance.now();
  let storyT = 0;

  let silent = false;
  let muted = false;
  let audio = null;
  let audioReady = false;

  let endingShown = false;
  let activeLine = -1;
  let chapterIndex = 0;
  let chapterTimer = 0;

  let nextAutoLantern = T.LANTERNS_START;
  let autoLanternIndex = 0;
  let hintDismissed = false;
  let toastTimer = 0;
  let lastLanternClick = 0;

  /* ---- Small UI helpers -------------------------------------------------- */

  function showToast(message, duration) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), duration || 3400);
  }

  function updateMuteUi() {
    exp.classList.toggle("is-muted", muted);
    if (soundBtn) {
      const silentViewing = silent && state !== "idle";
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
      soundBtn.setAttribute("aria-label", silentViewing ? "Sound is off for this silent viewing" : muted ? "Unmute sound" : "Mute sound");
      soundBtn.title = (silentViewing ? "Silent viewing" : muted ? "Unmute sound" : "Mute sound") + " (M)";
    }
  }

  function updatePauseUi() {
    exp.classList.toggle("is-paused", paused);
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
      pauseBtn.setAttribute("aria-label", paused ? "Resume" : "Pause");
      pauseBtn.title = (paused ? "Resume" : "Pause") + " (Space)";
    }
    if (state !== "idle") {
      exp.dataset.state = paused ? "paused" : endingShown ? "ending" : "playing";
    }
  }

  function setChapter(index, instant) {
    if (index === chapterIndex && !instant) return;
    chapterIndex = index;
    clearTimeout(chapterTimer);
    const apply = () => {
      const c = CHAPTERS[index];
      if (chapterNum) chapterNum.textContent = c.num;
      if (chapterName) chapterName.textContent = c.name;
      if (chapterName) chapterName.classList.remove("is-swapping");
    };
    if (instant) {
      apply();
      return;
    }
    if (chapterName) chapterName.classList.add("is-swapping");
    chapterTimer = setTimeout(apply, 300);
  }

  function setHintVisible(visible) {
    if (lanternHint) lanternHint.classList.toggle("is-visible", !!visible);
  }

  function autoInterval(idx) {
    return 2.25 + 0.75 * (0.5 + 0.5 * Math.sin(idx * 1.618 + 0.4));
  }

  /* ---- Timeline -> DOM --------------------------------------------------- */

  function applyTimeline(t, instant) {
    // Active narration line.
    let next = -1;
    for (let i = 0; i < LINES.length; i++) {
      if (t >= LINES[i].start && t < LINES[i].end) {
        next = i;
        break;
      }
    }
    if (next !== activeLine) {
      if (activeLine >= 0 && lineEls[activeLine]) lineEls[activeLine].classList.remove("is-active");
      activeLine = next;
      if (next >= 0 && lineEls[next]) {
        lineEls[next].classList.add("is-active");
        if (srStatus) srStatus.textContent = linePlain[next];
      } else if (srStatus && !endingShown) {
        srStatus.textContent = "";
      }
    }

    // Chapter marker.
    let desired = 0;
    for (let i = CHAPTERS.length - 1; i >= 0; i--) {
      if (t >= CHAPTERS[i].start) {
        desired = i;
        break;
      }
    }
    if (instant) {
      chapterIndex = desired;
      setChapter(desired, true);
    } else if (desired !== chapterIndex) {
      setChapter(desired, false);
    }

    // Progress bar.
    if (progressBar) {
      progressBar.style.transform = "scaleX(" + clamp(t / T.DURATION, 0, 1).toFixed(4) + ")";
    }

    // Invitation to release lanterns.
    const canTap = state === "playing" && !paused && !endingShown && !hintDismissed;
    setHintVisible(canTap && t >= 65.2 && t < T.ENDING);

    // Ending.
    if (t >= T.ENDING && !endingShown && state !== "idle") showEnding();
  }

  function showEnding() {
    endingShown = true;
    state = "ending";
    exp.classList.add("is-ending");
    updatePauseUi();
    if (ending) {
      ending.classList.add("is-visible");
      ending.setAttribute("aria-hidden", "false");
    }
    setHintVisible(false);
    if (srStatus) {
      srStatus.textContent = "Merry Christmas. May every light you give find its way back to you.";
    }
  }

  /* ---- Starting, resetting, replaying ------------------------------------ */

  function resetScene() {
    renderer.reset();
    for (let i = 0; i < lineEls.length; i++) lineEls[i].classList.remove("is-active");
    activeLine = -1;
    clearTimeout(chapterTimer);
    chapterIndex = 0;
    if (chapterNum) chapterNum.textContent = CHAPTERS[0].num;
    if (chapterName) {
      chapterName.textContent = CHAPTERS[0].name;
      chapterName.classList.remove("is-swapping");
    }
    endingShown = false;
    ending.style.transition = "none";
    ending.classList.remove("is-visible");
    ending.setAttribute("aria-hidden", "true");
    void ending.offsetWidth;
    ending.style.transition = "";
    exp.classList.remove("is-ending");
    if (progressBar) progressBar.style.transform = "scaleX(0)";
    hintDismissed = false;
    setHintVisible(false);
    nextAutoLantern = T.LANTERNS_START;
    autoLanternIndex = 0;
    lastLanternClick = 0;
  }

  function dropAudio() {
    if (audio) {
      try {
        audio.dispose();
      } catch (err) {
        /* ignored */
      }
    }
    audio = null;
    audioReady = false;
  }

  function start(opts) {
    opts = opts || {};
    if (state !== "idle") return;
    startToken++;
    const token = startToken;

    const wantSilent = !!opts.silent;
    dropAudio();
    resetScene();

    silent = wantSilent;
    muted = wantSilent;
    updateMuteUi();
    paused = false;
    pausedAt = 0;
    ambientT = 0;
    storyT = 0;
    lastFrame = performance.now();

    state = "playing";
    exp.classList.remove("is-idle", "is-paused");
    exp.classList.add("is-playing");
    exp.dataset.state = "playing";
    if (intro) {
      intro.classList.add("is-hidden");
      intro.setAttribute("aria-hidden", "true");
    }
    // Return focus to the stage so keyboard shortcuts work straight after clicking Begin / Replay.
    if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    updatePauseUi();
    applyTimeline(0, true);

    if (wantSilent) {
      clockReady = true;
      startPerf = performance.now();
      return;
    }

    // Sound path: prepare audio, then release the visual clock just ahead of the score.
    clockReady = false;
    startAudio(token);
  }

  async function startAudio(token) {
    let leadMs = 140;
    try {
      const a = new AudioEngine();
      await a.init();
      if (token !== startToken) {
        a.dispose();
        return;
      }
      const ctx = a.ctx;
      if (ctx.state === "suspended") {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 450)),
        ]);
      }
      if (token !== startToken) {
        a.dispose();
        return;
      }
      audio = a;
      audio.setMuted(false);
      a.start();
      audioReady = true;
      leadMs = Math.max(80, Math.min(400, (a.scoreStart - ctx.currentTime) * 1000 + 12));
    } catch (err) {
      if (token !== startToken) return;
      dropAudio();
      silent = true;
      muted = true;
      updateMuteUi();
      showToast("Sound couldn't start here — the story will play in silence.");
    }
    if (token !== startToken) return;
    // If the page was paused before sound finished warming up, keep it paused at zero.
    if (paused) {
      pausedAt = 0;
    } else {
      startPerf = performance.now() + leadMs;
    }
    clockReady = true;
    lastFrame = performance.now();
  }

  function replay() {
    if (state === "idle") return;
    startToken++;
    dropAudio();
    paused = false;
    autoPausedByVisibility = false;
    state = "idle";
    exp.classList.add("is-idle");
    exp.classList.remove("is-ending", "is-paused");
    start({ silent: false });
    if (srStatus) srStatus.textContent = "Replaying The Longest Night.";
  }

  /* ---- Audio controls ---------------------------------------------------- */

  function toggleMute() {
    if (state === "idle") return;
    if (silent || !audio || !audioReady) {
      showToast(
        silent
          ? "You chose a silent viewing. Press Replay to watch it again with sound."
          : "Sound isn't available right now."
      );
      return;
    }
    muted = !muted;
    audio.setMuted(muted);
    // If the film was resumed while muted, the audio context may still be
    // suspended from the earlier pause — wake it when sound comes back on.
    if (!muted && !paused) audio.resume();
    updateMuteUi();
    if (srStatus) srStatus.textContent = muted ? "Sound muted." : "Sound on.";
  }

  function togglePause() {
    if (state === "idle" || !clockReady) return;
    const now = performance.now();
    if (!paused) {
      pausedAt = Math.max(0, (now - startPerf) / 1000);
      paused = true;
      if (audio) audio.suspend();
    } else {
      startPerf = now - pausedAt * 1000;
      paused = false;
      // Resume the context even while muted so unmuting later is instant.
      if (audio) audio.resume();
    }
    updatePauseUi();
    if (srStatus) srStatus.textContent = paused ? "Paused." : "Playing.";
  }

  /* ---- Light: lantern releases ------------------------------------------- */

  function releaseLanternAt(clientX, clientY, strong, withSound) {
    if (state === "idle" || paused) return false;
    if (renderer.lanterns.length > 34) renderer.lanterns.shift();
    renderer.spawnLanternAtClient(clientX, clientY, strong);
    if (withSound !== false && audio && audioReady && !muted && !silent) {
      audio.lanternChime(!!strong);
    }
    if (!hintDismissed) {
      hintDismissed = true;
      setHintVisible(false);
    }
    return true;
  }

  function onStageClick(e) {
    if (state === "idle" || paused) return;
    const target = e.target;
    if (target && target.closest && target.closest("button, a, .ending__actions")) return;
    const now = performance.now();
    if (now - lastLanternClick < 70) return;
    lastLanternClick = now;
    releaseLanternAt(e.clientX, e.clientY, true, true);
  }

  /* ---- Debug / QA hooks -------------------------------------------------- */

  function debugSetTime(t) {
    t = clamp(Number(t) || 0, 0, T.DURATION);
    if (state === "idle") {
      start({ silent: true });
      // Jumping starts quiet for clean screenshots; only use audio when the film is already running.
    } else {
      // Cancel any pending sound warm-up so the jump is deterministic.
      startToken++;
      clockReady = true;
    }
    if (paused) {
      paused = false;
      updatePauseUi();
    }
    storyT = t;
    pausedAt = t;
    startPerf = performance.now() - t * 1000;
    clockReady = true;
    endingShown = false;
    exp.classList.remove("is-ending");
    state = "playing";
    ending.style.transition = "none";
    ending.classList.remove("is-visible");
    ending.setAttribute("aria-hidden", "true");
    void ending.offsetWidth;
    ending.style.transition = "";

    renderer.lanterns.length = 0;
    nextAutoLantern = T.LANTERNS_START;
    autoLanternIndex = 0;
    if (t >= T.LANTERNS_START) {
      let spawnAt = T.LANTERNS_START;
      let idx = 0;
      while (spawnAt <= t && idx < 60) {
        const age = t - spawnAt;
        renderer.spawnLanternAuto(idx);
        const l = renderer.lanterns[renderer.lanterns.length - 1];
        if (age > l.life) {
          renderer.lanterns.pop();
        } else {
          l.age = age + 0.35;
          l.x += l.vx * age;
          l.y -= l.vy * age * 0.94;
        }
        idx++;
        spawnAt += autoInterval(idx);
      }
      autoLanternIndex = idx;
      nextAutoLantern = spawnAt;
    }
    for (let i = 0; i < lineEls.length; i++) lineEls[i].classList.remove("is-active");
    activeLine = -1;
    applyTimeline(t, true);
    if (srStatus) srStatus.textContent = linePlain[activeLine >= 0 ? activeLine : 0] || "";
  }

  function debugReleaseLantern(x, y) {
    if (state === "idle") start({ silent: true });
    const cx = x == null ? window.innerWidth * 0.5 : x;
    const cy = y == null ? window.innerHeight * 0.62 : y;
    return releaseLanternAt(cx, cy, true, true);
  }

  function getState() {
    let realT = paused ? pausedAt : Math.max(0, (performance.now() - startPerf) / 1000);
    return {
      state,
      t: storyT,
      realT,
      paused,
      clockReady,
      muted,
      silent,
      audioReady,
      audioState: audio && audio.ctx ? audio.ctx.state : null,
      audioTime: audio && audio.ctx ? Math.max(0, audio.ctx.currentTime - audio.scoreStart) : null,
      endingShown,
      activeLine,
      chapter: chapterIndex,
      lanterns: renderer.lanterns.length,
    };
  }

  /* ---- Frame loop -------------------------------------------------------- */

  function advanceStory(realT) {
    // Auto-released wishing lanterns emerge from the village once the star is lit.
    let guard = 0;
    while (realT >= nextAutoLantern && guard < 12) {
      renderer.spawnLanternAuto(autoLanternIndex++);
      if (audio && audioReady && !muted && !silent) audio.lanternChime(false);
      nextAutoLantern += autoInterval(autoLanternIndex);
      guard++;
      if (renderer.lanterns.length > 40) renderer.lanterns.shift();
    }
    storyT = Math.min(realT, T.DURATION + 60);
    applyTimeline(Math.min(realT, T.DURATION), false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, 0.05);

    if (state === "idle") {
      ambientT += dt;
      renderer.draw(0, ambientT, { attract: true, ending: false });
      return;
    }

    if (!clockReady) {
      ambientT += dt;
      renderer.draw(0, ambientT, { attract: true, ending: false });
      return;
    }

    let realT;
    if (paused) {
      realT = pausedAt;
    } else {
      ambientT += dt;
      realT = Math.max(0, (now - startPerf) / 1000);
      advanceStory(realT);
    }

    renderer.draw(Math.min(realT, T.DURATION), ambientT, {
      attract: false,
      ending: endingShown,
      paused,
    });
  }

  /* ---- Events ------------------------------------------------------------ */

  if (beginBtn) beginBtn.addEventListener("click", () => start({ silent: false }));
  if (silentBtn) silentBtn.addEventListener("click", () => start({ silent: true }));
  if (replayBtn) replayBtn.addEventListener("click", replay);
  if (soundBtn) soundBtn.addEventListener("click", toggleMute);
  if (pauseBtn) pauseBtn.addEventListener("click", togglePause);

  exp.addEventListener("click", onStageClick);

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    renderer.setPointer(nx, ny);
  });
  document.addEventListener("pointerleave", () => renderer.setPointer(0, 0));
  window.addEventListener("blur", () => renderer.setPointer(0, 0));

  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key;
    if (key === "m" || key === "M") {
      if (state !== "idle") {
        e.preventDefault();
        toggleMute();
      }
      return;
    }
    if (key === " " || key === "Spacebar" || e.code === "Space") {
      const el = e.target;
      if (el && el.closest && el.closest("button, a, input, textarea, select")) return;
      if (state === "idle") return;
      e.preventDefault();
      togglePause();
    }
  });

  function onResize() {
    renderer.resize();
  }
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", () => setTimeout(onResize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (state !== "idle" && clockReady && !paused) {
        autoPausedByVisibility = true;
        togglePause();
      }
    } else if (autoPausedByVisibility) {
      autoPausedByVisibility = false;
      if (paused) togglePause();
      lastFrame = performance.now();
    }
  });

  /* ---- Boot -------------------------------------------------------------- */

  window.__longestNight = {
    begin: () => start({ silent: false }),
    beginSilent: () => start({ silent: true }),
    restart: replay,
    togglePause,
    toggleMute,
    releaseLantern: debugReleaseLantern,
    setTime: debugSetTime,
    getState,
    film: renderer,
    lines: LINES,
    timeline: T,
  };

  updateMuteUi();
  exp.dataset.state = "idle";
  requestAnimationFrame((now) => {
    lastFrame = now;
    frame(now);
  });
})();

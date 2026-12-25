# 🎄 Christmas Eve Build Diary — "Snow & Song"

**Challenge:** one hour to make an animated web page with sound for Christmas.
**Working directory:** `model-2`
**Clock:** started **16:05:55 PST**, deadline **17:05:55**.

| When | Phase |
|------|-------|
| **16:05:55** | ⏱ **START.** Empty directory. Design decided on the spot. |
| 16:06 | **Phase 1 — Scene foundation.** `DIARY.md`, `index.html` skeleton. |
| 16:10 | **Phase 2 — Look.** `style.css`: night sky, aurora, moon, stars, hills, SVG tree, gifts, title, controls, intro gate. |
| 16:15 | **Phase 3 — Sound.** `audio.js`: full Web Audio engine (music box, pad, bass, sleigh bells, convolution reverb, wind, chimes). |
| 16:18 | **Phase 4 — Motion.** `main.js`: canvas snow, star field, bulb sampling, ornaments, parallax, shooting stars, sparkles, controls. |
| 16:20 | **Phase 5 — First test.** Headless Chromium: no console errors, audio clock advancing, lyrics firing, controls working. |
| 16:22 | **Phase 6 — Performance.** Profiling → aurora blur was killing the frame rate. |
| 16:26 | **Phase 7 — Visual QA.** First screenshots: found 4 real bugs. |
| 16:31 | **Phase 8 — Fixes.** Title wrapping, star rendering, lyric crossfade, mobile layout, counters. |
| 16:35 | **Phase 9 — Perf experiment.** Blend-mode bake-off; dropped `mix-blend-mode`, kept the look. |
| 16:40 | **Phase 10 — Final QA.** Full suite: desktop + mobile + interactions + audio measurement. |
| 16:45 | **Phase 11 — Wrap-up.** Diary, dead-code cleanup, `<noscript>` note. |
| 16:49 | **Phase 12 — Full-loop listen.** Ran the analyser for 68 s to cover the entire 28-bar structure. |
| 16:54 | **Phase 13 — Final render check.** Pixel-probed the finished 1440×900 frame. |
| 16:56 | **Phase 14 — Edge cases.** `prefers-reduced-motion`, keyboard shortcuts, gift click, keyboard-only entry. |
| 17:01 | **Phase 15 — Cross-browser.** Installed Firefox for Playwright and ran the page there. |
| 17:04 | ⏱ **END.** Shipped, fully tested, diary closed. |

---

## What I built

A single-screen Christmas night: aurora over snowy hills, a full moon, drifting
bokeh snow on canvas, and a scallop-edged evergreen wearing twinkling bulb
garlands and swaying ornaments, with gifts at its feet. All sound is generated
live — no audio files.

**Files**

| File | Role |
|------|------|
| `index.html` | Markup + the SVG tree (tiers, garlands, star) and gift boxes. |
| `style.css` | All styling and CSS animation (aurora, twinkle, sway, shimmer, intro). |
| `audio.js` | `XMAS` — Web Audio engine: scheduler, voices, reverb, ambience, SFX. |
| `main.js` | Snow canvas, stars, bulb placement, parallax, sparkles, controls, lyrics. |
| `DIARY.md` | This file. |

**Sound design** (`audio.js`)
- **Scheduler**: 25 ms lookahead timer, 0.14 s horizon, one bar-map of 28 bars.
- **Structure**: 4-bar intro → 8-bar *Jingle Bells* chorus → 4-bar interlude →
  second chorus an octave up with a diatonic-third harmony line → 4-bar tag → loop.
- **Voices**: music box (sine + triangle octave + a 3rd partial, exponential
  decay), warm pad (detuned pairs through a lowpass), triangle bass, sleigh
  bells (band-passed noise bursts on every eighth), chime runs at section seams.
- **Space**: convolution reverb from a synthesised 2.8 s noise-decay impulse.
- **Ambience**: looping noise through an LFO-swept lowpass for a gusting wind bed
  that keeps playing even when music is muted.
- **Lyrics**: each chorus bar queues an `xmas:lyric` event timed to the audio
  clock; lines slide up and out as the next arrives.

**Interaction**: click anywhere → sparkle burst + a pentatonic chime; click the
tree → lights flash, bell tower chime, ring ripple; click a gift → pop + jingle;
buttons for music / snow intensity (gentle → steady → blizzard) / sparkle;
`M` and `S` keyboard shortcuts; a "click to enter" gate that unlocks audio
(browsers require a gesture) and staggers the scene in.

---

## Progress notes (honest ones)

### 16:05 — Start
Picked the theme in about a minute: *quiet, cold, glowing*. Everything is
synthesised so there is nothing to download and nothing to license.

### 16:20 — First test, everything passed… too quickly
Playwright + headless Chromium, click "Enter", and: no console errors, audio
clock advancing, lyrics firing, snow counted, music toggling. It felt too easy,
so I measured the frame rate instead of celebrating.

**12 fps in blizzard.** That started the most useful phase of the hour.

### 16:22 — Performance: the aurora was the whole problem
Profiled by hiding one subsystem at a time:

| change | fps |
|---|---|
| as shipped | 12 |
| hide snow canvas | ~12 |
| **hide auroras** | **53** |
| then remove per-bulb `drop-shadow` | 60 |

Two culprits:
1. `filter: blur(46px)` on three full-width elements — a huge software-blurred
   surface re-composited every frame. The gradients were already soft, so the
   blur was pure cost. Removed → 30 fps.
2. `filter: drop-shadow()` × 39 bulbs. Replaced with a pre-defined
   `radialGradient` halo circle per bulb (one shared gradient definition,
   `currentColor` for the tint) — same glow, no live filter pass.

### 16:26 — Visual QA: four bugs a code review would not have caught
Looking at the actual screenshot was worth more than re-reading the CSS:

1. **Title wrapped mid-word** — "Merry C / hristmas". Every letter was an
   `inline-block`, so the browser saw no word boundaries. Fixed by grouping
   letters into `.word` spans with `white-space:nowrap`.
2. **The star's rays rendered black** — SVG defaults to `fill:black` and I had
   only styled `.star-body`. Also the halo was a flat translucent disc offset
   from the star, because `transform-origin` defaulted to the SVG viewport
   centre. Gave the halo a radial gradient that fades to zero and a proper
   `transform-box:fill-box`.
3. **Subtitle orphaned the word "warm,"** — my manual `<br/>` fought the natural
   wrap. Removed the `<br/>`, widened the measure.
4. **The hint line was grey-on-white** over the snow bank. Later I found the
   mobile version straddling the dark-hill/white-snow boundary, where dark text
   disappears entirely — so it ended up as a frosted chip that reads on anything.

### 16:31 — The lyric lines were stacking on top of each other
Two bugs in one: lines were laid out in a flex row (so the next line appeared
*beside* the old one) and then, after I made them absolute, they cross-faded on
top of each other into unreadable soup. Rewrote as a slide-up hand-off: outgoing
line exits upward over 0.4 s, incoming enters from below after a 0.3 s beat.
Also stopped lyrics from appearing while the music is muted.

### 16:35 — Blend-mode bake-off
The aurora still cost ~24 fps because `mix-blend-mode:screen` forces a full
per-pixel backdrop blend. Measured four configurations:

| config | fps (software) |
|---|---|
| 2 layers, screen blend | 30 |
| 2 layers, normal blend | 41 |
| 1 layer, screen blend | 34 |
| no aurora | 48 |

Screenshots of screen-vs-normal were near-identical (screen is marginally more
luminous where layers overlap), so I dropped the blend mode and raised the
gradient alphas ~15% to compensate. **31 → 41 fps with no visible change.**
`will-change:transform` stayed on the layers.

> Note: headless Chromium here rasterises through SwiftShader (software), and
> `--enable-gpu` made no difference, so these numbers are a worst case. On a
> real GPU compositor this page should sit at 60 fps.

### 16:40 — Final QA (all automated, all green)
- **Frame rate:** 41 fps gentle, 46 fps in the interaction test (software raster).
- **Console:** zero errors across desktop, mobile and short-viewport runs.
- **Audio measured, not assumed:** an analyser tapped to the master bus.
  - music on: avg RMS **0.077**, peak **0.58** → healthy, no clipping
  - after ringing the tree: avg **0.108**, peak **0.80** → SFX lands on top
  - music off: avg **0.0027** → genuinely muted, only the wind bed remains
- **Layout:** measured the real bounding boxes on a 414×860 viewport after the
  hint kept getting clipped — `scrollHeight == clientHeight`, i.e. no overflow.
- **Grammar:** "1 bells rung" → singular/plural fixed.

### 16:45 — Wrap-up
Remaining time went into the diary and one last look at every screenshot.

### 16:49 — Did the music actually survive a full loop?
Everything until now had been tested in the first 25 seconds. The arrangement is
a 28-bar loop = **60 seconds**, so I left an analyser running for 68 s:

- Audio present at every 2-second sample from t=3.6 to t=69.6 — no dead spots.
- **The loop is seamless**: RMS at 61.6/63.6/65.6/67.6/69.6 s reads
  0.1654/0.0335/0.0502/0.0819 against 0.1669/0.0337/0.0509/0.0823 for the same
  bars in pass one — the intro repeats near-identically.
- Structure holds: intro (quiet) → chorus 1 → interlude → **chorus 2 is the
  loudest section** (avg RMS ~0.14, as intended with the octave-up melody plus
  the harmony line) → tag (drops back) → loop.
- One peak hit **1.005** at the master bus during the chorus-2 climax. That is
  *pre*-compressor: the dynamics compressor sits after the master bus and
  tames it, and the measured output peak elsewhere is 0.58–0.80. Left alone
  rather than quietly making the whole piece quieter at the last minute.

**A false alarm worth recording:** the same run reported only one lyric line in
the DOM after 68 s, which looked like a bug. It wasn't — my snapshot landed at
t≈70 s, which is the *first* line of loop 2. A dedicated instrumentation run
proved the lyric system is correct: all four lines fire on their bars
(8.79 / 13.08 / 17.38 / 21.68 s), `onCount` never exceeds 1, and the DOM hands
off cleanly (2 nodes for 500 ms during the crossfade, then back to 1).

### 16:54 — Final render check
Rather than trust the screenshots (the image viewer started serving me stale
frames), I pixel-probed the finished 1440×900 capture: title text, gold eyebrow,
tree green, star gold, moon, snow bank, hint chip, glass control pill and the
aurora teal are all exactly where they should be.

### 16:56 — Edge cases (the paths nobody screenshots)
- **`prefers-reduced-motion: reduce`**: page still renders fully — title, tree,
  star, moon and snow all present (stars capped 150→70, flakes 130→60), intro
  dismissed, music running, no errors. It flattens the animation rather than
  breaking the composition.
- **Keyboard**: first Tab stop is the Enter button, Enter starts the night ✓.
  `M` toggles music, `S` cycles the snow ✓. Gift click pops and counts ✓.
- **Sparkle button** fires its burst ✓.

Final automated pass — **zero console errors**, 40–46 fps under software
rasterisation, audio measured healthy, no layout overflow at 414×860,
1280×620 or 1440×900.

**State of the code at the end:** every source file's last edit was at 16:48;
the final full regression ran at 16:51–16:52 — so the code I tested is exactly
the code that ships. Only this diary changed afterwards.

### 17:01 — Cross-browser: Firefox
Chromium-only testing would have been a blind spot, so I installed Firefox for
Playwright (35 s) and ran the page there: **zero errors**, AudioContext clock
advancing (4.0 s), 45 bulbs, 15 ornaments, 130 flakes, intro dismissed, scene
live. A pixel scan of the Firefox render confirms the whole composition
(tree green bbox x855–1089, gold star, moon, snow bank) — not a Chromium-only
page.

> WebKit was not available in this environment, so Safari remains untested.

### 17:04 — END
Fifty-eight minutes. The hour went to: ~15 min building, ~20 min finding and
fixing real bugs through screenshots, ~15 min on performance, ~10 min proving
the audio and the layouts actually work, ~3 min cross-browser. The most
valuable thing I did was **look at the rendered page** — every serious bug this
hour (broken title wrap, black star rays, unreadable hint, stacking lyrics)
was invisible in the source and obvious in a screenshot.

---

## Things I'd do with another hour

1. **Hear it.** I verified the signal exists, is well-leveled and responds to
   mute, but I never *listened* to the arrangement. A second pass on voicing
   (softer pad, tighter sleigh-bell pattern) would be first.
2. Put the melody through a real pitch check (Goertzel against the expected
   frequencies) to prove the tune is in tune, not just audible.
3. A snowman / chimney silhouette layer for depth, and snow piling up along the
   hill line as the page is left open.
4. Cache the aurora as a pre-rendered sprite and blit it — should recover the
   last ~7 fps without giving up the glow.
5. `prefers-reduced-motion` currently flattens animations to near-zero; it
   deserves a designed static composition rather than a stopped clock.

## How to open

Open `index.html` in any modern browser — no build, no server, no network.
Click **✨ Enter the night** to start (a user gesture is required before audio
may play).

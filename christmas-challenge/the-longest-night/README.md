# The Longest Night

*A little film about the light we carry for one another.*

![The star wakes above the old tree](assets/preview-star.jpg)

**The Longest Night** is a short, sound-on Christmas Eve film that runs entirely in the browser. A small red-coated child carries a lantern through the snow to a sleeping village and its great dark tree. One by one the windows remember, the tree remembers, and the whole sky answers.

| Opening | Merry Christmas | On a phone |
| --- | --- | --- |
| ![Title screen](assets/preview-intro.jpg) | ![The ending card](assets/preview-ending.jpg) | ![Phone view](assets/preview-phone.jpg) |

Everything in the frame is drawn by hand in Canvas 2D and every sound is synthesized live with the Web Audio API. There are no images, videos, audio samples, libraries, trackers, or network requests at runtime. The whole piece is static files and works offline — including opened directly from disk.

## Run it

Any of these works:

```bash
# Option 1 — a tiny local server (recommended)
python3 -m http.server 8000
# then open http://localhost:8000

# Option 2 — just open the file
open index.html          # macOS
xdg-open index.html      # Linux
```

No build step, no install, no `node_modules`.

## The film

A ~90-second story in three acts, followed by a coda of falling snow and floating lanterns:

| Act | Time | What happens |
| --- | --- | --- |
| **I — The Quiet** | 0:00 – 0:30 | Dusk over the mountains. A child walks the ridge with a lantern to a dark village and a towering, unlit tree. |
| **II — The Wonder** | 0:30 – 0:57.5 | One by one the cottage and church windows warm. Bottom to top, 250+ fairy lights wake across the tree. The child raises her lantern. |
| **III — The Wish** | 0:57.5 – 1:32 | The star ignites on the musical downbeat at 0:57.5. Aurora curtains unfurl, shooting stars cross the sky, and wishing lanterns rise from the village into the light. |
| **Ending** | 1:32 – | *Merry Christmas* — with a replay button and an invitation to keep releasing lanterns into the night. |

### Sound

The score is an original 3/4 lullaby in D major at 72 bpm, synthesized note by note in `js/audio.js` — warm pads, cello, felted piano, bass, bells, sleigh bells, wind ambience and a warm stereo room reverb built from parallel damped delay lines and allpass diffusers. A few moments are scored to picture:

- window chimes as the cottages wake (around 0:31)
- rising chimes as the tree's lights climb its tiers (around 0:44)
- a shimmering glissando, boom and bell cluster on the **star ignition at 0:57.5**
- the final D-major chord on the downbeat at 1:32.5
- a soft bell for every wishing lantern; a brighter two-note chime for every lantern *you* release

Audio only starts after you press **Begin the story** (a real user gesture), so autoplay policies are respected. Prefer quiet? Choose **Watch in silence instead** — the same film runs with no audio at all.

## Controls

| Action | Input |
| --- | --- |
| Begin with sound / without sound | **Begin the story** / **Watch in silence instead** |
| Release a lantern (after the story starts) | Click or tap anywhere on the stage |
| Pause / resume | **Space**, or the pause button (a small "Paused" pill appears) |
| Mute / unmute | **M**, or the speaker button |
| Replay from the ending | **Replay the story** |
| Explore the sky | Move the pointer — mountains, village and snow drift with a little parallax |

If you switch tabs mid-film the film pauses itself and resumes when you return. If sound cannot start for any reason, the film gracefully continues in silence with a short notice.

## Project layout

```
index.html              semantic page shell and overlays
styles.css              typography, intro, story lines, ending, responsive + reduced-motion rules
assets/
  fonts/fonts.css       Latin-subset WOFF2 fonts embedded as data URIs (works over file://)
  fonts/*.ttf, woff2/   original TTF sources and subsetted WOFF2s
  preview-*.jpg         stills from the finished film (used above)
js/
  audio.js              AudioEngine: score, instruments, ambience, chimes (window.LongestNightAudio)
  engine.js             timeline, seeded RNG, glow sprites, scene data, layout/camera + renderer base
  sky.js                sky, stars, moon, aurora, shooting stars, snow, star flash
  landscape.js          mountain ranges, snowy hills, village of cottages + church, foreground snowfield
  figures.js            the child, lantern, footprints, Christmas tree, star topper, burst, wishing lanterns
  film.js               frame orchestration (layers, camera, pointer parallax)
  app.js                clock, narration, chapters, controls, lantern interaction, ending, a11y
DIARY.md                timestamped build log from the one-hour challenge
```

### How it is put together

- **One shared clock.** Story time is computed from `performance.now()` offset against a lead time so the visual star ignition and the musical downbeat land together. Pausing the film suspends the `AudioContext` (which freezes its clock) and resumes it in step.
- **Hand-drawn Canvas 2D.** The world is authored in a `1600 × 1000` virtual space and mapped to the viewport with a camera anchored to the snowline. The camera slowly pushes in, pulls back on the star ignition, then drifts; the wide layout centres the village and tree, while phones pan with the child and settle on the tree. Sky, aurora, snow and the ignition flash are drawn in screen space.
- **Layered compositing.** Back to front: sky → far ranges → back hill → village terrace, pines, cottage/church and window light → foreground snowfield → tree → star, burst, motes → footprints → child → lanterns → screen-space flash and snow. Warm light uses cached radial-gradient sprites with `lighter`/`screen` blending; the aurora is painted into a half-resolution buffer and blurred as it is composited.
- **A light reverb.** The room tail is a compact stereo network of eight damped comb delays per ear feeding four allpass diffusers, damped with one-pole IIR filters. It gives the ensemble its airy size while remaining cheap enough to run reliably alongside the animation on modest devices.
- **Seeded determinism.** Stars, snow, houses, tree lights and baubles come from small seeded PRNGs, so the village composes the same way every visit while the story remains alive.
- **No dependencies, no build.** Seven classic scripts and two stylesheets; works from `file://` or any static host.

## Accessibility & performance

- Semantic landmarks and headings, a descriptive `role="img"` label for the canvas, a visually hidden live region, and `aria-live` narration; each narration line is announced once as it becomes active.
- Full keyboard operation, visible focus rings, and labelled icon buttons with pressed states; focus returns to the stage when the film starts so **Space** and **M** work immediately.
- `prefers-reduced-motion` is respected: CSS entrances and ambient UI animations are disabled, and snow falls more gently.
- Canvas resolution is capped at 2× DPR. Idle/attract mode, the film, and the ending all run on one `requestAnimationFrame` loop with clamped delta time.
- Responsive layouts for wide desktop, compact/square, and phone portrait; verified at 1440×900, 1280×720, 1024×768, 844×390 landscape and 390×844 portrait.

## Verification

Tested with headless Chromium via Playwright:

- zero console errors and zero page errors over both `file://` and HTTP; all fonts load, no network requests beyond the project files
- audio offline-rendered through the full 116-second score: no NaNs, peak ≈ 0.68 (no clipping), RMS rising from about −30 dB in the intro to −16 dB at the star and fading in the coda
- full-length real-time playback in Chromium (with audio running under the default autoplay policy) through the ending: the audio clock tracked the film clock with only its usual small, constant latency, and every narration line, chapter change, auto lantern and the ending overlay fired on cue
- real-click audio start, plus controls for pause/resume, mute, replay, silent viewing, lantern chimes and auto-pause when hidden
- audio-unavailable fallback verified by removing `AudioContext`
- narration checked for overlaps across the entire timeline; 93 words revealed in ten lines
- screenshots at key story beats on desktop and phone, including replay and ending states

## Credits

- Concept, illustration, animation, score, and code: built from scratch for the one-hour Christmas challenge (see `DIARY.md`).
- Typefaces: **Cormorant Garamond** (Christian Thalmann / Catharsis Fonts) and **Jost** (Owen Earl / indestructible type*), both under the SIL Open Font License.
- With thanks to every lantern you have ever left on for someone else.

*Merry Christmas — may every light you give find its way back to you.*

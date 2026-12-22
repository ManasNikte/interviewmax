# Film pass v2: looks, shots and pixel effects

Studio root: this folder (`studio/`). Shared toolkit: `common/lib.js`, `common/fx.js`, `common/film.html`.
Read `../learning-autopilot/CLAUDE.md` ("Make the film") for the base rules; this file adds what changed.

## What changed in the toolkit (already done; do not edit common/)
- **Looks** (after the Lemo-Opuscar style library): each film has `look.js` = `{ look, accent, title }`. Looks:
  `blueprint` (white outlines on blue drafting paper, translucent fills, no shadows), `iso` (light paper, near-orthographic
  long lens, matte pastel objects, dark ink labels), `keynote` (dark stage, glossy, soft shadows, bloom), `holo` (cyan
  wireframe, additive glow, scanlines). Materials adapt automatically; label colours come from CSS per look.
  Assigned: dsa=blueprint, sql=iso, apis=keynote, sysdesign=iso, micro=blueprint, prod=keynote, ai=holo.
- **Shots** (after Video ShotCraft's grammar), automatic in `run()`: opening wordmark lockup for the first ~4.7 s of
  scene 0; each concept's title types on and rises word by word with an accent rule; a chapter card ("07  Title")
  slides across in the last 0.5 s of a scene and away in the first 0.5 s of the next; the key tag gets a light sweep and
  a small sparkle as it lands; an end-card lockup. Keep important animation and narration-critical visuals out of the
  first 0.5 s and last 0.5 s of each scene (the card covers them), and out of the first ~4.7 s of scene 0.
- **Pixel effects** (after PixelFX: low-res seeded effects, colour + additive light pass, pure function of time):
  `fx(kind, at, u, t0, opts)` from lib.js, called inside a scene's `update(u, lt)` every frame like `label()`.
  `at` = a 3D point `V(x,y,z)` (projected) or `[x, y]` screen px. Shows from scene time `t0` for its duration.
  Kinds and meaning (use them for what they mean, never as decoration):
  - `spark` (0.6 s): impact: a request/packet lands, a write hits, a pointer lands.
  - `boom` (1.3 s): failure: crash, outage, lost data, a rejected request, an injection attack.
  - `zap` (0.7 s, `opts.to` = end point): a fast path or a push: cache hit, server push, a signal, an alert firing.
  - `sparkle` (1.1 s): success: correct answer found, test passes, Accepted, healthy, consistent.
  - `ring` (0.9 s, `opts.flat` 0.3–0.5 for a ring on the floor): broadcast / fan-out / deploy wave.
  - `poof` (0.9 s): something removed: eviction, pod killed, row deleted, instance drained.
  - `spawn` (1.0 s): something created: new pod, new replica, new connection, new node.
  - `fire` (loops; `opts.until` = end time, `opts.w` width): overload / hot spot (until the fix lands).
  - opts: `pal` (fire | ice | holy | arcane | elec | toxic | smoke | teal), `size` (0.6–2), `n`, `seed`.
  Time every effect to the narration with `lt(i)` (start of line i) plus the animation's own timing, exactly where the
  object it marks is at that moment (use the same expressions the scene uses for positions). 4–10 effects per film is
  right: only at moments that carry meaning; at most one effect at a time in most shots.

## Checking your work
- Render stills at the exact times of your effects: `FFMPEG=$(../../kvenv/bin/python -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())") ../../common/heavy.sh node ../../common/render.js . preview t1 t2 ...`
  (run inside `films/<id>/`; `heavy.sh` is a lock so only one Chrome/Kokoro/Whisper job runs at a time on this machine;
  always go through it). Stills land in `stills/t<time>.jpg`. Full contact sheets: `../../common/heavy.sh ../../common/stills.sh .`
  then look at `stills/sheet*.jpg`.
- Look at every still you render. In the new look check: labels readable against the background (iso is light: dark
  text; blueprint is blue), nothing cut off, no label over another label or over the caption band (bottom ~170 px) or
  the top-left title area (first ~7.5 s of a scene) or the top-right chip/key tag, effects sitting on the right object.
- Every frame must stay a pure function of time. Never keep state between frames.
- Do NOT run build.sh, web.sh or rebuild_all.sh (one render queue runs at the end). Do not edit common/ or other films.

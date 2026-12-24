> **v3: one standalone video per lesson.** Every lesson's sources live in `lessons/<lesson-id>/` (lines.py, scenes.js,
> look.js, film.html, timeline.json) and are built with `common/lesson_build.sh` / `common/lesson_queue.sh` on top of
> `common/lesson.js` and the per-course kits in `kits/`. The full recipe is [BRIEF_v3.md](BRIEF_v3.md). The large
> per-course films described below are the older v2 pipeline, kept for the shared toolkit (`common/`) and concept scenes.
> Audio, clips and mp4s are not in git; the finished videos are in the `lessons-v3` GitHub release.

# Studio: how the 3D films are made

Each course film is a three.js scene drawn frame by frame in headless Chrome and piped into ffmpeg, with narration
from the open-source Kokoro text-to-speech model (voice `am_michael`) and a quiet ambient pad generated in code. The
same pipeline made the Heat Ledger explainer films.

```
films/<course>/lines.py    narration: scene, say (spoken), cap (caption), hold
films/<course>/scenes.js   one 3D scene per concept, built on common/lib.js
common/tts.py              Kokoro → voice.wav + timeline.json (when each line starts)
common/check.py            faster-whisper re-transcribes every line to catch mispronunciations
common/stills.sh           stills of every scene + contact sheets, to review before rendering
common/mix.py              ambient pad under the voice, ducked while it speaks → mix.wav
common/build.sh            render frames in parallel chunks → film.mp4 (1080p, 60 fps, BT.709, loudness -16 LUFS, captions burned in)
common/web.sh              1080p60 web copy for the site (CRF 24)
common/heavy.sh            run memory-heavy steps one at a time (Chrome, Kokoro, Whisper) on small machines
common/fx.js               pixel effects (spark, boom, zap, sparkle, ring, poof, spawn, fire), seeded, pure function of time
films/<course>/look.js     the course's visual style: blueprint, iso, keynote or holo
```

### Credits for the film toolkit
The ideas behind three parts of the toolkit come from open-source Claude Code skills. No code was copied; the
approaches were re-implemented here:
- Visual looks follow the style-library approach of [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by
  Lemomo: each style fixes materials, colour logic, type and camera grammar. Its style texts are CC BY-NC 4.0; none are
  included here.
- Pixel effects follow [PixelFX](https://github.com/patch-gg/pixelfx) by Patch (MIT), itself adapting Hugo Duprez's
  Sprite Fusion VFX method: palette ramps, a colour pass plus an additive light pass, seeded randomness.
- Titles, chapter cards and the end card follow the shot grammar of
  [Video ShotCraft](https://github.com/Vincentwei1021/video-shotcraft) by Vincent Wei (Apache-2.0): one motion per shot,
  hold the wordmark at least a second after it settles, ease-out curves without overshoot.

Every frame is a pure function of time (`FILM.renderAt(t)`), so chunks render in parallel and always match the
narration's timeline.

## Setup (once)

```bash
cd studio
python3 -m venv kvenv && kvenv/bin/pip install kokoro-onnx soundfile numpy scipy imageio-ffmpeg faster-whisper
mkdir -p kmodel && curl -L -o kmodel/kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -L -o kmodel/voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
npm init -y && npm i puppeteer-core@23 three@0.169
```

Google Chrome must be installed (render.js drives it). The model files are about 340 MB.

## Make a film

```bash
cd studio/films/<course>
python3 lines.py
../../kvenv/bin/python ../../common/tts.py
../../kvenv/bin/python ../../common/check.py
../../common/stills.sh .          # then look at stills/sheet*.jpg
../../kvenv/bin/python ../../common/mix.py
../../common/build.sh . 2         # 2 parallel chunks; about 20 frames/s per chunk on an M-series Mac
../../common/web.sh <course>
```

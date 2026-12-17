# Astronomy legends: 50 reels made only with code

50 vertical (9:16, 1080×1920, 30 fps) reels, each at least 60 seconds, about famous astronomers and
space pioneers. Every frame is drawn procedurally on an HTML canvas: no images, footage or stock assets.

| File | What it does |
|---|---|
| `reels.js` | The 50 scripts: each beat is a visual + a narration line (`*word*` = highlighted caption). |
| `engine.js` | The drawing engine: stylized portraits, planets, comets, galaxies, black holes, charts, captions. |
| `player.html` | Plays any reel in the browser (also the render target, with `?render`). |
| `narrate_all.py` | Voices every beat with Kokoro TTS and writes `timings.js`; pads gaps so no reel is under 60 s. |
| `render_all.mjs` | Renders every reel with **Puppeteer** (pre-installed Chromium) + ffmpeg to `out/NN-id.mp4`. |
| `check.mjs` | Renders one frame of every visual type, for a quick visual check. |
| `captions.mjs` | Writes `POSTING.md`: a ready-to-paste caption and hashtags per reel. |

## Rebuild everything

```bash
npm install                      # puppeteer-core (uses /opt/pw-browsers/chromium, --headless --no-sandbox)
python narrate_all.py MODEL_DIR  # needs: pip install kokoro-onnx soundfile + the Kokoro model files
node render_all.mjs 3 30         # 3 parallel workers, 30 fps
node captions.mjs
```

Kokoro model files: https://github.com/thewh1teagle/kokoro-onnx/releases (tag `model-files-v1.0`).

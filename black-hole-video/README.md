# What if you fell into a black hole? (animated short)

A 62-second vertical (1080×1920) explainer video, drawn entirely in code on an HTML canvas.

- `index.html` — the video itself. Open it in a browser: play, pause, scrub, optional drone sound.
- `render.mjs` — renders the animation frame by frame to `black-hole.mp4` (needs Playwright + ffmpeg):
  `node render.mjs [out.mp4] [fps]`
- `black-hole.mp4` — the rendered video, 30 fps, H.264.
- `black-hole-voiceover.mp4` — the same video with a narrated voiceover and a quiet drone bed.
- `narrate.py` — builds the voiceover with the open-source Kokoro TTS (voice `am_michael`), timing each
  line to its caption, then muxes it in: `python narrate.py MODEL_DIR [video.mp4] [out.mp4] [voice]`
  (needs `pip install kokoro-onnx soundfile` and the model files from
  https://github.com/thewh1teagle/kokoro-onnx/releases, tag `model-files-v1.0`).

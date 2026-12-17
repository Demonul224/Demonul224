# What if you fell into a black hole? (animated short)

A 62-second vertical (1080×1920) explainer video, drawn entirely in code on an HTML canvas.

- `index.html` — the video itself. Open it in a browser: play, pause, scrub, optional drone sound.
- `render.mjs` — renders the animation frame by frame to `black-hole.mp4` (needs Playwright + ffmpeg):
  `node render.mjs [out.mp4] [fps]`
- `black-hole.mp4` — the rendered video, 30 fps, H.264.

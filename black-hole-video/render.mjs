// Renders index.html frame by frame into an MP4 (1080x1920, 30 fps).
// Usage: node render.mjs [out.mp4] [fps]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
// works with a local or a global playwright install
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || path.join(dir, 'black-hole.mp4');
const fps = Number(process.argv[3] || 30);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(path.join(dir, 'index.html')).href + '?render');
await page.evaluate(() => document.fonts.ready);
const dur = await page.evaluate(() => window.DURATION);

const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });

const total = Math.round(dur * fps);
for (let i = 0; i < total; i++) {
  const b64 = await page.evaluate(t => { window.renderAt(t); return document.getElementById('stage').toDataURL('image/png').split(',')[1]; }, i / fps);
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  if (i % fps === 0) process.stdout.write(`\r${Math.round(i / fps)}s / ${dur}s`);
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close();
console.log(`\nWrote ${out}`);

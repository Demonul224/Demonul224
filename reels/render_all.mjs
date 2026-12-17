// Renders every reel to out/NN-id.mp4 with Puppeteer (pre-installed Chromium) + ffmpeg.
// Usage: node render_all.mjs [workers=3] [fps=30] [only-id ...]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const [workers = 3, fps = 30, ...only] = process.argv.slice(2).map((v, i) => (i < 2 ? Number(v) : v));
const outDir = path.join(dir, 'out'); fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/opt/pw-browsers/chromium',
  headless: true,
  args: ['--headless', '--no-sandbox', '--disable-gpu'],
});

async function openPage() {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('page error:', e.message));
  await page.goto('file://' + path.join(dir, 'player.html') + '?render');
  await page.evaluate(() => document.fonts.ready);
  return page;
}

function encoder(out, wav, total, bed) {
  // voice + ambient bed that ducks under the voice (sidechain), vivid color grade + soft vignette
  return spawn('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-i', wav,
    '-stream_loop', '-1', '-i', bed,
    '-filter_complex',
    '[0:v]eq=saturation=1.25:contrast=1.05:gamma=1.05,vignette=angle=PI/9[v];' +
    '[1:a]aresample=48000,loudnorm=I=-15:TP=-1.5,aformat=channel_layouts=stereo,asplit=2[vo][key];' +
    `[2:a]atrim=0:${total},volume=0.42,afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, total - 0.35)}:d=0.35[m];` +
    '[m][key]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350[duck];' +
    '[vo][duck]amix=inputs=2:duration=longest:normalize=0,apad[a]',
    '-map', '[v]', '-map', '[a]', '-t', String(total),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
}

async function renderOne(page, id, n) {
  const { total } = await page.evaluate(id => reelTiming(id), id);
  const out = path.join(outDir, `${String(n).padStart(2, '0')}-${id}.mp4`);
  const ff = encoder(out, path.join(dir, 'audio', id + '.wav'), total, path.join(dir, 'music', `bed${(n - 1) % 4}.wav`));
  const frames = Math.ceil(total * fps);
  for (let f = 0; f < frames; f++) {
    const b64 = await page.evaluate((id, t) => { renderReel(id, t); return document.getElementById('cv').toDataURL('image/jpeg', 0.92).slice(23); }, id, f / fps);
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  if (code !== 0) throw new Error(`ffmpeg failed for ${id}`);
  return out;
}

const ids = (await (await openPage()).evaluate(() => REELS.map(r => r.id))).map((id, i) => [id, i + 1])
  .filter(([id]) => !only.length || only.includes(id));
let next = 0, done = 0;
const t0 = Date.now();
await Promise.all(Array.from({ length: workers }, async () => {
  const page = await openPage();
  while (next < ids.length) {
    const [id, n] = ids[next++];
    await renderOne(page, id, n);
    console.log(`[${++done}/${ids.length}] ${id}  (${Math.round((Date.now() - t0) / 1000)}s)`);
  }
}));
await browser.close();

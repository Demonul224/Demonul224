// Renders a mid-beat frame of every distinct visual into PNGs (contact-sheet check).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const out = process.argv[2] || 'check-frames'; fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--headless', '--no-sandbox'] });
const page = await browser.newPage(); await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
await page.goto('file://' + path.resolve('player.html') + '?render'); await page.evaluate(() => document.fonts.ready);
const shots = await page.evaluate(() => { const seen = new Set(), list = [];
  for (const r of REELS) r.beats.forEach((b, i) => { const v = b[0].split(':')[0]; if (!seen.has(v)) { seen.add(v); list.push([r.id, i, v]); } }); return list; });
for (const [id, i, v] of shots) {
  const b64 = await page.evaluate((id, i) => { const tm = reelTiming(id), b = tm.beats[i]; renderReel(id, b.s + b.d * .6); return document.getElementById('cv').toDataURL('image/jpeg', .8).split(',')[1]; }, id, i);
  fs.writeFileSync(`${out}/${v}.jpg`, Buffer.from(b64, 'base64'));
}
console.log(shots.length, 'visuals; errors:', errs.length ? errs : 'none');
await browser.close();

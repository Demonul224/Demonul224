// Writes POSTING.md: a ready-to-paste caption + hashtags for every reel.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const REELS = createRequire(import.meta.url)('./reels.js');
const clean = s => s.replace(/\*/g, '');
const tagOf = name => '#' + name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '');
const base = '#astronomy #space #science #history #spacefacts #didyouknow #reels';
let md = '# Astronomy legends: 50 reels, ready to post\n\nEach file in `out/` is 1080×1920, 30 fps, H.264 + AAC, with voiceover and captions burned in.\n\n';
REELS.forEach((r, i) => {
  const n = String(i + 1).padStart(2, '0');
  const hook = clean(r.beats[0][1]);
  const body = r.beats.slice(1).map(b => clean(b[1])).join(' ');
  md += `## ${n}. ${r.name}\n\nFile: \`out/${n}-${r.id}.mp4\`\n\n\`\`\`\n${hook}\n\n${body}\n\nFollow for more astronomy legends.\n\n${tagOf(r.name.split(' &')[0])} ${base}\n\`\`\`\n\n`;
});
fs.writeFileSync('POSTING.md', md);
console.log('wrote POSTING.md');

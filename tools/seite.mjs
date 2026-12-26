// seite.mjs — puts the site together (npm run build): the game, ready built in spiel/, is the front
// page; the lily that used to be there is built as before and moves to /lilie/. /v4/ and /test/ stay.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, renameSync } from 'node:fs';

execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' });
mkdirSync('dist/lilie', { recursive: true });
for (const f of ['index.html', 'assets']) renameSync(`dist/${f}`, `dist/lilie/${f}`);
for (const f of ['favicon.svg', 'apple-touch-icon.png', 'og-image.png']) cpSync(`dist/${f}`, `dist/lilie/${f}`);
cpSync('spiel', 'dist', { recursive: true });

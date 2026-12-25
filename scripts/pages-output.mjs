// Turns the OpenNext (Workers) build in .open-next/ into a Cloudflare Pages "advanced mode" output directory.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';

const out = '.open-next/assets';
const npx = (...args) => execFileSync('npx', args, { stdio: 'inherit' });

// Prerendered pages -> assets (normally done by `opennextjs-cloudflare deploy`).
npx('opennextjs-cloudflare', 'populateCache', 'local');

// One self-contained module; the `_worker.js/` directory form is uploaded as is.
npx('wrangler', 'deploy', '--dry-run', '--outdir', '.open-next/bundle');
mkdirSync(`${out}/_worker.js`, { recursive: true });
copyFileSync('.open-next/bundle/worker.js', `${out}/_worker.js/index.js`);

// Hashed build files and public/ are served by Pages directly and never invoke the Worker.
writeFileSync(
  `${out}/_routes.json`,
  JSON.stringify({
    version: 1,
    include: ['/*'],
    exclude: ['/_next/static/*', '/icons/*', '/favicon.ico', '/player-poster.png', '/robots.txt'],
  })
);
writeFileSync(`${out}/_headers`, '/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n');

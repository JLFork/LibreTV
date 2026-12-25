// Turns the OpenNext (Workers) build in .open-next/ into a Cloudflare Pages "advanced mode" output directory.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';

const out = '.open-next/assets';
const npx = (...args) => execFileSync('npx', args, { stdio: 'inherit' });

// Prerendered pages -> assets (normally done by `opennextjs-cloudflare deploy`).
npx('opennextjs-cloudflare', 'populateCache', 'local');

// One self-contained module in the `_worker.js/` directory form.
npx('wrangler', 'deploy', '--dry-run', '--outdir', '.open-next/bundle');
mkdirSync(`${out}/_worker.js`, { recursive: true });
// Pages bundles it again with its own wrangler and no compatibility settings, which only resolves builtins spelled `node:x`.
const worker = readFileSync('.open-next/bundle/worker.js', 'utf8').replace(
  /^(import [^"\n]* from )"([^"\n]+)";$/gm,
  (line, head, name) => (builtinModules.includes(name) ? `${head}"node:${name}";` : line)
);
writeFileSync(`${out}/_worker.js/index.js`, worker);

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

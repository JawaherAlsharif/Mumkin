// Runs on every Vercel deploy: update the database, then build the site.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { migrate } from './migrate.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'deploy/public');

// Previews never touch the real database
if (process.env.VERCEL_ENV === 'production') await migrate();
else console.log('Not a production deploy, database left as is');

execSync('npm run build', {
  cwd: path.join(root, 'frontend'),
  stdio: 'inherit',
  env: { ...process.env, VITE_API_URL: '/api' },
});

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'frontend/dist'), path.join(out, 'Prototype'), { recursive: true });

await build({
  entryPoints: [path.join(root, 'deploy/large-uploads.js')],
  outfile: path.join(out, 'Prototype/large-uploads.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  define: { 'process.env.NODE_ENV': '"production"' },
});

const page = path.join(out, 'Prototype/index.html');
const html = fs.readFileSync(page, 'utf8');
fs.writeFileSync(page, html.replace('<head>', '<head>\n    <script src="/Prototype/large-uploads.js"></script>'));
console.log('Site ready');

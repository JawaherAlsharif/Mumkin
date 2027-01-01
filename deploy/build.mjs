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

// Link preview when the site is shared
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost:3000';
const title = 'ممكّن | منصة عربية لإدارة الهاكاثونات';
const about = 'تجمع المنظم والراعي والمشارك والمحكّم في نظام واحد متكامل';
const image = `https://${domain}/Prototype/share.jpg`;
fs.copyFileSync(path.join(root, 'deploy/share.jpg'), path.join(out, 'Prototype/share.jpg'));

// Visitor counts (Vercel Web Analytics). Invitation links carry a secret, so
// only the page is reported: no codes and nothing after ? or #.
const analytics = `
    <script>
      window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
      window.va('beforeSend', function (event) {
        var page = new URL(event.url);
        var path = page.pathname.replace(/(invite\\/)[^/]+/, '$1link');
        return Object.assign({}, event, { url: page.origin + path });
      });
    </script>
    <script defer src="/_vercel/insights/script.js"></script>`;

const head = `
    <script src="/Prototype/large-uploads.js"></script>
    <meta name="description" content="${about}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ممكّن" />
    <meta property="og:locale" content="ar_SA" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${about}" />
    <meta property="og:url" content="https://${domain}/Prototype/" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${image}" />${analytics}`;

const page = path.join(out, 'Prototype/index.html');
const html = fs
  .readFileSync(page, 'utf8')
  .replace(/<title>.*?<\/title>/s, `<title>${title}</title>`)
  // charset stays first so Arabic is read correctly
  .replace(/<meta charset=[^>]*>/i, (charset) => charset + head);
if (!html.includes(head)) throw new Error('index.html changed: could not add the page settings');
fs.writeFileSync(page, html);
console.log('Site ready');

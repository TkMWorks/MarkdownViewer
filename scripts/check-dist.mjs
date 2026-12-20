// Gate on dist/: fails the deploy if the build isn't safe to publish on the shared platform.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const errors = [];
const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`check-dist FAILED: ${dist}/index.html is missing`);
  process.exit(1);
}
const files = walk(dist);
const html = readFileSync(join(dist, 'index.html'), 'utf8');

if (!/<meta[^>]+http-equiv="Content-Security-Policy"/i.test(html)) errors.push('index.html has no CSP <meta> tag');
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) errors.push('index.html has an inline <script>');
if (/\sstyle=|<style[\s>]/i.test(html)) errors.push('index.html has inline styles (the CSP forbids them)');
if (/(?:src|href)="https?:\/\/(?!(?:websites\.)?tkmworks\.co\.in)[^"]*\.(?:js|css)"/i.test(html)) errors.push('index.html loads script/CSS from another origin');
for (const f of files) {
  if (f.endsWith('.map')) errors.push(`source map shipped: ${f}`);
  if (/\.(js|css|html)$/.test(f) && /localhost|127\.0\.0\.1/.test(readFileSync(f, 'utf8')))
    errors.push(`localhost reference in ${f}`);
}
// The daily Odisha theme is private: it is served by the platform at /_tkm/, never shipped from here.
if (!html.includes('href="/_tkm/css/styles.css"')) errors.push('index.html must load the shared theme from /_tkm/css/styles.css');
if (!html.includes('src="/mode-init.js"')) errors.push('index.html must load /mode-init.js (dark fallback + saved mode)');
if (!html.includes('src="/_tkm/js/theme-init.js"')) errors.push('index.html must load the shared theme from /_tkm/js/theme-init.js');
const LEAK = /data-day-theme|oklch\(|pattachitra|konark|similipal|chilika|mahanadi|sambalpuri|padma/i;
const scan = (d) => (existsSync(d) ? walk(d) : []);
const sources = [...scan('src'), ...scan('public'), 'index.html', 'vite.config.ts', ...files].filter((f) => /\.(js|mjs|ts|css|html|svg|json|md)$/.test(f) && !f.endsWith('check-dist.mjs'));
for (const f of new Set(sources)) {
  if (f.endsWith('README.md')) continue;
  const m = LEAK.exec(readFileSync(f, 'utf8'));
  if (m) errors.push(`protected theme content ("${m[0]}") in ${f}: keep it in CodeCommit`);
}
if (!files.some((f) => /assets\/.+\.js$/.test(f.replaceAll('\\', '/')))) errors.push('no hashed JS in assets/');

if (errors.length) {
  console.error('check-dist FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log(`check-dist OK (${files.length} files)`);

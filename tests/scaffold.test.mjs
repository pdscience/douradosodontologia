import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('scaffold has astro scripts and config', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts.build, 'astro build');
  assert.match(readFileSync('astro.config.mjs', 'utf8'), /outDir:\s*['"]dist['"]/);
  assert.match(readFileSync('astro.config.mjs', 'utf8'), /douradosodontologia\.com\.br/);
});
test('global css and js preserve contracts', () => {
  const css = readFileSync('src/styles/global.css', 'utf8');
  assert.match(css, /url\(\/assets\/fonts\//);
  assert.match(css, /\.pro-card > \*:not\(\.pro-photo\)\{/);
  const js = readFileSync('src/scripts/main.js', 'utf8');
  assert.match(js, /data-profile/);
  assert.match(js, /bookingForm\.addEventListener\('submit'/);
});
test('public contains seo files and referenced assets', () => {
  assert.ok(existsSync('public/robots.txt'));
  assert.ok(existsSync('public/sitemap.xml'));
  assert.ok(existsSync('public/assets/Patricia_franco.jpeg'));
  assert.ok(existsSync('public/assets/fonts/92zatBhPNqw73oTd4g.woff2'));
});

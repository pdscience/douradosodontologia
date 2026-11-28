import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('deploy configs publish dist and seo files ship', () => {
  assert.match(readFileSync('netlify.toml', 'utf8'), /publish\s*=\s*"dist"/);
  assert.match(readFileSync('wrangler.toml', 'utf8'), /pages_build_output_dir\s*=\s*"dist"/);
  assert.match(readFileSync('_headers', 'utf8'), /Cache-Control/);
  assert.ok(existsSync('dist/index.html'));
  assert.ok(existsSync('dist/robots.txt'));
  assert.ok(existsSync('dist/sitemap.xml'));
  assert.ok(!existsSync('index.html'));
});

test('Node version is pinned for deploy hosts', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.engines.node, '>=22.23.4');
  assert.equal(readFileSync('.nvmrc', 'utf8').trim(), '24');
  assert.match(readFileSync('netlify.toml', 'utf8'), /NODE_VERSION\s*=\s*"24"/);
});

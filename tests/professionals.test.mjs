import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { professionals } from '../src/data/professionals.js';

test('professionals are rendered once from data', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  assert.equal((html.match(/class="pro-card"/g) || []).length, 4);
  for (const id of ['maria', 'hisadora', 'simone', 'patricia']) {
    assert.match(html, new RegExp('data-profile="' + id + '"'));
  }
  const select = html.match(/<select id="bookDoctor"[\s\S]*?<\/select>/)[0];
  assert.match(select, /Dra\. Patricia Franco/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld.employee.length, 4);
  for (const p of professionals) {
    assert.ok(html.includes(p.name), 'missing name ' + p.name);
    assert.ok(html.includes(p.cro), 'missing CRO ' + p.cro);
    assert.ok(html.includes(p.photo), 'missing photo ' + p.photo);
  }
});

test('professionals are sourced from the data module rather than hardcoded', () => {
  const script = readFileSync('src/scripts/main.js', 'utf8');
  assert.match(script, /import \{ professionals \} from '\.\.\/data\/professionals\.js'/);
  assert.match(script, /Object\.fromEntries\(professionals\.map\(/);
  assert.doesNotMatch(script, /var doctors = \{\s*maria:/);

  const page = readFileSync('src/pages/index.astro', 'utf8');
  assert.match(page, /import \{ professionals \} from '\.\.\/data\/professionals\.js'/);
  assert.match(page, /<ProCard\s+professional=\{/);
  assert.match(page, /professionals\.map/);

  assert.ok(existsSync('src/components/ProCard.astro'));
  assert.ok(existsSync('src/components/ProfileModal.astro'));
});

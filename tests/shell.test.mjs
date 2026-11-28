import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('built shell preserves head, sections and reveal contract', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  assert.match(html, /<html lang="pt-BR" class="no-js">/);
  assert.match(html, /rel="canonical" href="https:\/\/www\.douradosodontologia\.com\.br\/"/);
  for (const id of ['inicio','sobre','pilares','especialidades','diferencial','tecnologia','profissionais','clinica','depoimentos','filosofia','escolha','contato']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /<noscript><style>\[data-reveal\],\[data-reveal="clip"\]\{opacity:1!important;transform:none!important;clip-path:none!important\}<\/style><\/noscript>/);
  assert.equal((html.match(/(?<!\[)data-reveal(?=[\s=>])/g) || []).length, 81);
  assert.match(html, /application\/ld\+json/);
});

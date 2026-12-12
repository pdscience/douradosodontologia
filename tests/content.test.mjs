import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { specialties, bookingExtras } from '../src/data/specialties.js';
import { reviews } from '../src/data/reviews.js';

test('specialties and reviews are data driven without regressing options', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  assert.equal((html.match(/class="spec-row"/g) || []).length, 6);
  assert.equal((html.match(/class="review-card"/g) || []).length, 6);
  const select = html.match(/<select id="bookSpecialty"[\s\S]*?<\/select>/)[0];
  assert.equal((select.match(/<option\b/g) || []).length, 9);
  assert.match(select, /Cirurgia Bucomaxilofacial/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld.medicalSpecialty.length, 6);
  assert.equal(ld.hasOfferCatalog.itemListElement.length, 6);
  assert.equal((html.match(/class="gallery-group"/g) || []).length, 2);
});

test('specialties, previews and reviews are sourced from the data modules', () => {
  const page = readFileSync('src/pages/index.astro', 'utf8');
  assert.match(page, /import \{ specialties, bookingExtras \} from '\.\.\/data\/specialties\.js'/);
  assert.match(page, /import \{ reviews \} from '\.\.\/data\/reviews\.js'/);
  assert.match(page, /<SpecialtyRow\s/);
  assert.match(page, /specialties\.map/);
  assert.match(page, /<ReviewCard\s/);
  assert.match(page, /reviews\.map/);
  assert.doesNotMatch(page, /<li class="spec-row"/);
  assert.doesNotMatch(page, /<article class="review-card"/);
  assert.match(page, /'medicalSpecialty': specialties/);
  assert.match(page, /'itemListElement': specialties\.map/);

  const script = readFileSync('src/scripts/main.js', 'utf8');
  assert.match(script, /import \{ specialties \} from '\.\.\/data\/specialties\.js'/);
  assert.match(script, /var specNames = specialties;/);
  assert.doesNotMatch(script, /var specNames = \['Implantodontia'/);

  assert.ok(existsSync('src/components/SpecialtyRow.astro'));
  assert.ok(existsSync('src/components/ReviewCard.astro'));
});

test('data values survive into the built page', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const select = html.match(/<select id="bookSpecialty"[\s\S]*?<\/select>/)[0];
  for (const name of [specialties, bookingExtras].flat()) {
    assert.ok(select.includes('<option>' + name + '</option>'), 'missing option ' + name);
  }
  for (const review of reviews) {
    assert.ok(html.includes(review.name), 'missing review name ' + review.name);
    if (review.text) assert.ok(html.includes(review.text), 'missing review text ' + review.name);
    if (review.reply) assert.ok(html.includes(review.reply), 'missing owner reply ' + review.name);
    assert.ok(html.includes(review.date), 'missing review date ' + review.name);
  }
  assert.match(html, /aria-label="5 de 5 estrelas">★★★★★<\/div>/);
});

test('specialty denominator is data derived and JSON-LD escapes angle brackets', () => {
  const page = readFileSync('src/pages/index.astro', 'utf8');
  const script = readFileSync('src/scripts/main.js', 'utf8');
  const html = readFileSync('dist/index.html', 'utf8');
  const ldRaw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  assert.ok(page.includes("String(specialties.length).padStart(2, '0')"));
  assert.ok(script.includes("String(specNames.length).padStart(2, '0')"));
  assert.ok(page.includes("JSON.stringify(structuredData, null, 2).replace(/</g, '\\\\u003c')"));
  assert.doesNotMatch(ldRaw, /</);
  assert.match(html, /<span id="specCount">01 \/ 06<\/span>/);
});

test('first specialty preview is active in static markup without JS', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const frame = html.match(/<div class="spec-frame">([\s\S]*?)<span class="spec-stamp"/)[1];
  const images = frame.match(/<img[^>]*>/g) || [];
  assert.equal(images.length, 6);
  assert.match(images[0], /^<img class="is-active" /);
  assert.doesNotMatch(images[1], /class="is-active"/);
  assert.match(images[3], /class="spec-ortho"/);

  const page = readFileSync('src/pages/index.astro', 'utf8');
  assert.match(page, /index === 0 \? 'is-active'/);
  assert.doesNotMatch(page, /className: 'is-active'/);
});

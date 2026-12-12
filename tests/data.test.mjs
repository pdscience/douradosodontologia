import test from 'node:test';
import assert from 'node:assert/strict';
import { site } from '../src/data/site.js';
import { professionals } from '../src/data/professionals.js';
import { specialties, bookingExtras } from '../src/data/specialties.js';
import { reviews } from '../src/data/reviews.js';

test('single source of truth has the expected content', () => {
  assert.equal(site.url, 'https://www.douradosodontologia.com.br/');
  assert.equal(site.phone, '5567998422189');
  assert.equal(professionals.length, 4);
  assert.deepEqual(professionals.map(p => p.id), ['maria', 'hisadora', 'simone', 'patricia']);
  assert.equal(professionals[3].cro, 'CRO 6770 — MS');
  assert.equal(specialties.length, 6);
  assert.deepEqual(bookingExtras, ['Odontologia Geral', 'Cirurgia Bucomaxilofacial']);
  assert.equal(reviews.length, 6);
  assert.equal(reviews[0].name, 'Marcos Alves');
});

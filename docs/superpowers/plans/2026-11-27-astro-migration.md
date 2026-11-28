# Astro Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single static `index.html` with a static Astro project whose repeated content comes from data files and components, preserving current appearance, behavior, URLs and SEO.

**Architecture:** Astro static site (`outDir: dist`, no adapter) with a global stylesheet and one bundled client script. Repeated UI is rendered by `.astro` components from plain JS data modules; the existing CSS/JS state contracts and all deploy configs are preserved and updated for the build output.

**Tech Stack:** Astro, TypeScript config (`@astrojs/check`, `typescript`), Node 24 / npm 11, `node:test` for checks, headless Chrome for visual parity.

**Spec:** `docs/superpowers/specs/2026-11-27-astro-migration-design.md`

## Global Constraints

- Site URL: `https://www.douradosodontologia.com.br/`; phone digits: `556730212189`.
- Build command: `npm run build`; output directory: `dist`; no SSR/adapter and no framework islands.
- Data counts: 4 professionals, 6 specialties plus 2 booking-only options (`Odontologia Geral`, `Cirurgia Bucomaxilofacial`), 6 reviews.
- Preserve exactly: IDs, classes and `data-*` attributes used by the client script (`no-js`, `is-ready`, `data-reveal`, `is-visible`, `--delay`, `menu-open`, `modal-open`, `.modal.is-open`, `.is-success`, `.is-active`, `data-book`, `data-profile`, `data-close`).
- Marquees/galleries require exactly two identical groups because of `translateX(-50%)`.
- Fonts must be addressed as `/assets/fonts/...`; only referenced assets are copied to `public/assets/`; `assets/_arquivo` is excluded.
- `robots.txt` and `sitemap.xml` must be emitted at the site root from `public/`.
- No visual redesign, no Google API integration, no domain change, no commit or push unless the user asks.

## Review Focus

- Reveal elements default to `opacity:0`; if `data-reveal`/`is-visible` or the `is-ready` chain changes, content disappears — pinned in Task 3 shell test and Task 6 visual check.
- Font/image paths after CSS moves into `src/` — pinned in Task 1 scaffold test and Task 6 built-output check.
- Booking select must keep 8 options while JSON-LD keeps 6 specialties — pinned in Task 5 content test.
- Marquee loop needs two identical groups — pinned in Task 5 content test.
- SEO files must survive the build — pinned in Task 1 scaffold test and Task 6 deploy test.

---

### Task 1: Scaffold, static assets, global CSS and JS

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`
- Create: `src/styles/global.css`, `src/scripts/main.js`
- Create: `public/assets/**` (referenced assets only), `public/robots.txt`, `public/sitemap.xml`
- Test: `tests/scaffold.test.mjs`

**Interfaces:**
- Consumes: current `index.html` inline `<style>`, inline script, early `is-ready` script, and referenced asset paths.
- Produces: npm scripts `build`, `check`, `test`; `global.css` with absolute font URLs; `main.js` as a module; public assets at the same relative URLs.

- [ ] **Step 1: Write the failing test**

```js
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/scaffold.test.mjs`
Expected: FAIL because scaffold files do not exist yet.

- [ ] **Step 3: Create the scaffold and move static files**

Create `package.json` with dev dependencies `astro`, `@astrojs/check`, `typescript` and scripts `build`, `check` (`astro check`), `test` (`node --test tests/*.test.mjs`). Create `astro.config.mjs` with `site: 'https://www.douradosodontologia.com.br/'` and `outDir: 'dist'`. Create `tsconfig.json` extending `astro/tsconfigs/strict`. Copy the inline `<style>` content verbatim into `src/styles/global.css`, changing only font URLs to `/assets/fonts/...`. Copy the main inline script verbatim into `src/scripts/main.js`. Copy every asset URL referenced by `index.html` into `public/assets/` preserving paths; copy `robots.txt` and `sitemap.xml` into `public/`. Run `npm install`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test tests/scaffold.test.mjs`
Expected: PASS.

---

### Task 2: Data modules

**Files:**
- Create: `src/data/site.js`, `src/data/professionals.js`, `src/data/specialties.js`, `src/data/reviews.js`
- Test: `tests/data.test.mjs`

**Interfaces:**
- Consumes: literal values currently in `index.html` and the `doctors` object in `src/scripts/main.js`.
- Produces: `site` (contact/address/phone/URL), `professionals` (array of 4 objects with `id`, `name`, `initials`, `cro`, `specialty`, `bookSpecialty`, `photo`, `photoW`, `photoH`, `bio`, `sections`, `essence`, `tagline`), `specialties` (6 strings), `bookingExtras` (2 strings), `reviews` (6 objects with `name`, `stars`, `text`, `reply`, `date`).

- [ ] **Step 1: Write the failing test**

```js
import { site } from '../src/data/site.js';
import { professionals } from '../src/data/professionals.js';
import { specialties, bookingExtras } from '../src/data/specialties.js';
import { reviews } from '../src/data/reviews.js';

test('single source of truth has the expected content', () => {
  assert.equal(site.url, 'https://www.douradosodontologia.com.br/');
  assert.equal(site.phone, '556730212189');
  assert.equal(professionals.length, 4);
  assert.deepEqual(professionals.map(p => p.id), ['maria', 'hisadora', 'simone', 'patricia']);
  assert.equal(professionals[3].cro, 'CRO 6770 — MS');
  assert.equal(specialties.length, 6);
  assert.deepEqual(bookingExtras, ['Odontologia Geral', 'Cirurgia Bucomaxilofacial']);
  assert.equal(reviews.length, 6);
  assert.equal(reviews[0].name, 'Marcos Alves');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/data.test.mjs`
Expected: FAIL because data modules do not exist.

- [ ] **Step 3: Transcribe the data**

Create the four modules with the exact current values; preserve empty `text` for the Maria Eduarda review and the two owner replies whose source text was truncated. Use `photoW: 1600` and `photoH: 1067` for all professionals.

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test tests/data.test.mjs`
Expected: PASS.

---

### Task 3: Layout, header, footer and page shell

**Files:**
- Create: `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/SectionHead.astro`, `src/pages/index.astro`
- Modify: `src/scripts/main.js` (wire `doctors` import later in Task 4)
- Test: `tests/shell.test.mjs`

**Interfaces:**
- Consumes: `site` from `src/data/site.js`, `global.css`, early `is-ready` script, and the current page markup.
- Produces: `dist/index.html` with head metadata, all 12 active sections, header/footer, and 81 `data-reveal` elements.

- [ ] **Step 1: Write the failing test**

```js
test('built shell preserves head, sections and reveal contract', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  assert.match(html, /<html lang="pt-BR" class="no-js">/);
  assert.match(html, /rel="canonical" href="https:\/\/www\.douradosodontologia\.com\.br\/"/);
  for (const id of ['inicio','sobre','pilares','especialidades','diferencial','tecnologia','profissionais','clinica','depoimentos','filosofia','escolha','contato']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.equal((html.match(/data-reveal/g) || []).length, 81);
  assert.match(html, /application\/ld\+json/);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run build && node --test tests/shell.test.mjs`
Expected: FAIL because the Astro page does not exist yet.

- [ ] **Step 3: Build the layout and copy the static shell**

Create `BaseLayout.astro` containing the current head, OG/Twitter tags, canonical, global CSS import, the early inline `is-ready` script, skip link, `<Header />`, `<slot />`, `<Footer />`, and the bundled `<script>` import of `src/scripts/main.js`. Create `Header.astro` and `Footer.astro` from current markup, importing contact data from `site.js`. Create `SectionHead.astro` accepting `eyebrow`, `titleHtml`, `note`. Create `src/pages/index.astro` with the 12 active sections copied verbatim, still using hardcoded cards, rows and reviews.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run build && node --test tests/shell.test.mjs`
Expected: PASS.

---

### Task 4: Data-driven professionals

**Files:**
- Create: `src/components/ProCard.astro`, `src/components/ProfileModal.astro`
- Modify: `src/pages/index.astro`, `src/scripts/main.js`
- Test: `tests/professionals.test.mjs`

**Interfaces:**
- Consumes: `professionals` from Task 2; `doctors` map shape in `src/scripts/main.js`.
- Produces: 4 pro cards with `data-profile`, 3 booking options plus "Sem preferência", 4 JSON-LD employees, and profile modal population from the imported data.

- [ ] **Step 1: Write the failing test**

```js
test('professionals are rendered once from data', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  assert.equal((html.match(/class="pro-card"/g) || []).length, 4);
  for (const id of ['maria','hisadora','simone','patricia']) {
    assert.match(html, new RegExp('data-profile="' + id + '"'));
  }
  const select = html.match(/<select id="bookDoctor"[\s\S]*?<\/select>/)[0];
  assert.match(select, /Dra\. Patricia Franco/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld.employee.length, 4);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run build && node --test tests/professionals.test.mjs`
Expected: FAIL because cards are still hardcoded.

- [ ] **Step 3: Render professionals from data**

Create `ProCard.astro` accepting a `professional` prop and emitting the exact current card markup. Create `ProfileModal.astro` with the current modal shell. In `src/pages/index.astro`, map `professionals` to `<ProCard />`, build the `<option>` list from the same array, and build JSON-LD `employee` from it. In `src/scripts/main.js`, import `professionals` and construct `doctors` as `Object.fromEntries(professionals.map(p => [p.id, p]))` before the existing click handlers.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run build && node --test tests/professionals.test.mjs`
Expected: PASS.

---

### Task 5: Data-driven specialties, reviews and duplicated groups

**Files:**
- Create: `src/components/SpecialtyRow.astro`, `src/components/ReviewCard.astro`
- Modify: `src/pages/index.astro`, `src/scripts/main.js`
- Test: `tests/content.test.mjs`

**Interfaces:**
- Consumes: `specialties`, `bookingExtras`, `reviews` from Task 2.
- Produces: 6 specialty rows, 6 stacked preview images, 8 booking specialty options, 6 review cards, 6 JSON-LD specialties and 6 OfferCatalog entries, two identical marquee groups.

- [ ] **Step 1: Write the failing test**

```js
test('specialties and reviews are data driven without regressing options', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  assert.equal((html.match(/class="spec-row"/g) || []).length, 6);
  assert.equal((html.match(/class="review-card"/g) || []).length, 6);
  const select = html.match(/<select id="bookSpecialty"[\s\S]*?<\/select>/)[0];
  assert.equal((select.match(/<option\b/g) || []).length, 8);
  assert.match(select, /Cirurgia Bucomaxilofacial/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld.medicalSpecialty.length, 6);
  assert.equal(ld.hasOfferCatalog.itemListElement.length, 6);
  assert.equal((html.match(/class="gallery-group"/g) || []).length, 2);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run build && node --test tests/content.test.mjs`
Expected: FAIL because rows/reviews are still hardcoded.

- [ ] **Step 3: Render specialties and reviews from data**

Create `SpecialtyRow.astro` accepting `name`, `index` and `image`, and `ReviewCard.astro` accepting a `review`. Replace the six `<li class="spec-row">` blocks, six preview `<img>` tags and six review cards in `src/pages/index.astro` with maps over the data. Build the specialty select from `specialties` plus `bookingExtras`, and JSON-LD `medicalSpecialty`/`OfferCatalog` from `specialties` only. Update `src/scripts/main.js` to import `specialties` for `specNames` and keep two identical marquee/gallery groups.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run build && node --test tests/content.test.mjs`
Expected: PASS.

---

### Task 6: Deploy configuration, cleanup and parity verification

**Files:**
- Modify: `netlify.toml`, `vercel.json`, `_headers`, `_redirects`, `.htaccess`, `wrangler.toml`
- Delete: `index.html` (only after the build and parity checks pass)
- Test: `tests/deploy.test.mjs`

**Interfaces:**
- Consumes: `dist/` from `npm run build`.
- Produces: deployable configuration for Netlify, Vercel and Cloudflare, with SEO files present in the output and no root duplicate of the page.

- [ ] **Step 1: Write the failing test**

```js
test('deploy configs publish dist and seo files ship', () => {
  assert.match(readFileSync('netlify.toml', 'utf8'), /publish\s*=\s*"dist"/);
  assert.match(readFileSync('wrangler.toml', 'utf8'), /pages_build_output_dir\s*=\s*"dist"/);
  assert.match(readFileSync('_headers', 'utf8'), /Cache-Control/);
  assert.ok(existsSync('dist/index.html'));
  assert.ok(existsSync('dist/robots.txt'));
  assert.ok(existsSync('dist/sitemap.xml'));
  assert.ok(!existsSync('index.html'));
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run build && node --test tests/deploy.test.mjs`
Expected: FAIL because configs still publish `.` and the root `index.html` still exists.

- [ ] **Step 3: Update deploy configs and remove the old page**

Set `netlify.toml` to `command = "npm run build"` and `publish = "dist"`; set `wrangler.toml` `pages_build_output_dir = "dist"`; keep Vercel/Cloudflare header and redirect rules effective for the built paths; leave `.htaccess` consistent with the published root. After a successful build and the full test suite passing, delete root `index.html`.

- [ ] **Step 4: Verify build, types and all tests**

Run: `npm run build && npm run check && node --test tests/*.test.mjs`
Expected: PASS with no errors or warnings.

- [ ] **Step 5: Verify visual and behavioral parity in Chrome**

Render `dist/index.html` with headless Chrome at 1440, 900 and 390 px. Confirm: 12 sections visible, 4 professional cards with faces, 6 review cards, specialty preview selection, both modals opening with photo and text, booking form opening, header menu, and no hidden content caused by reveal classes.

- [ ] **Step 6: Commit only if asked**

Do not create a commit or push unless the user explicitly requests it.

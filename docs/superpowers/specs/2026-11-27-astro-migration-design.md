# Astro migration — design document

**Date:** 2026-11-27

## Intent and why

The site is a single static `index.html` (~170 KB: ~81 KB inline CSS, ~26 KB inline JS, 12 active sections, 4 deploy configurations). The user wants a migration to Astro to make future improvements easier. This is not a redesign: appearance, behavior, URLs and SEO must be preserved.

## Goals

- Centralize content that is currently duplicated: professionals (card markup, `doctors` JS object, booking `<select>`, JSON-LD `employee`), specialties (rows, preview images, `specNames`, select, JSON-LD), reviews (6 hardcoded cards), and contact data (mobile menu, footer, booking aside, JSON-LD).
- Introduce Astro components for repeated UI while keeping static output (no SSR, no React/Vue/Svelte islands).
- Keep every current interaction identical: reveal animations, specialty preview, modals with focus trap, booking form to WhatsApp, mobile menu, galleries/marquees, counters (currently dead code and safe to drop).
- Update every deploy configuration to build with `npm run build` and publish `dist/`.
- Verify parity with automated checks and headless Chrome at desktop, tablet and mobile widths.

## Non-goals

- No visual redesign, no new sections, no new copy.
- No Google Places API integration or other backend now.
- No domain/URL change.
- No framework islands or on-demand rendering.

## Anti-goals

- Breaking the CSS/JS state contract (`no-js`/`is-ready`, `data-reveal`/`is-visible`/`--delay`, `menu-open`, `modal-open`, `.modal.is-open`/`.is-success`, `.spec-frame img.is-active`). Reveal elements default to `opacity:0`, so a break hides content.
- Losing SEOAssets such as `/robots.txt` and `/sitemap.xml` from the published output.
- Shipping `assets/_arquivo` (5.6 MB of unreferenced, gitignored PDFs/images).

## Constraints

- Astro static output is `dist/`; all four deploy configs currently publish `.` with no build.
- 20 `@font-face` rules use relative `url(assets/fonts/...)`; global CSS must use `/assets/fonts/...` after moving into `src/`.
- Marquees and duplicated galleries use `translateX(-50%)` and require exactly two identical groups.
- JS binds at load to 58 IDs, 14 `[data-book]`, 4 `[data-profile]`, 5 `[data-close]` elements.
- Current URL: `https://www.douradosodontologia.com.br/`; phone digits `556730212189`.
- `wrangler.toml` is untracked; `.gitignore` already covers `dist/` and `node_modules/`.

## Approaches

1. **Full migration with data files and components (chosen).** Higher effort; removes duplication and gives future integrations a clear place.
2. Minimal Astro scaffold keeping the inline HTML/CSS/JS. Low risk, but almost no maintainability gain.
3. Astro with React/Vue/Svelte islands. Unnecessary complexity for this site.

## Decisions

- Scaffold: `package.json`, `astro.config.mjs` with `site`, `outDir: 'dist'`, no adapter; `tsconfig.json`; dev dependencies `astro`, `@astrojs/check`, `typescript`.
- Layout: `src/layouts/BaseLayout.astro` owns head metadata/OG/Twitter/canonical, global CSS import, early inline `is-ready` script, skip link, header and footer.
- Data: `src/data/site.js`, `professionals.js`, `specialties.js`, `reviews.js`. The booking select and JSON-LD are generated from these modules.
- Components: `Header`, `Footer`, `SectionHead`, `ProCard`, `ReviewCard`, `SpecialtyRow`, `BookingModal`, `ProfileModal`. One-off sections stay as markup in `src/pages/index.astro`.
- Assets: only referenced assets go to `public/assets/`; fonts addressed as `/assets/fonts/...`; `robots.txt` and `sitemap.xml` move to `public/` with unchanged content.
- JS: existing script moves to `src/scripts/main.js`, loaded via Astro `<script>` (bundled module, no `client:*`); imports the professional data module to build the `doctors` map.
- JSON-LD is generated in Astro from data with `JSON.stringify` and escaped `<`.
- Deploy configs `netlify.toml`, `vercel.json`, `_headers`, `_redirects`, `wrangler.toml`, `.htaccess` updated for the `dist/` output.
- Root `index.html` is deleted only after build and parity verification.

## Reviewer additions

- Keep the two booking-only options `Odontologia Geral` and `Cirurgia Bucomaxilofacial` in the select; they are not part of the six JSON-LD specialties.
- Move `robots.txt` and `sitemap.xml` into `public/` so they ship in `dist/`.

## Left to the builder

Exact file names, component granularity, small CSS path adjustments, and final deploy-config header/redirect details.

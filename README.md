# Karam Alnajjar, portfolio

**Live: [karamnajj.github.io](https://karamnajj.github.io)**

One page, one GPU particle system. The same 65,536 grains form my name, a muscle recovery map, 4,122 classified tweets and a Chladni figure, and scroll position alone decides which.

![The top of the page: the name Karam Alnajjar made of dark grains on a pale ground](docs/screenshot.png)

I wrote the brief. Claude wrote the code. [HOW_IT_WORKS.md](HOW_IT_WORKS.md) explains it in plain language.

## Run it

Needs Node 22.12 or newer.

```bash
npm ci
```
```bash
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | development server on http://localhost:4321 |
| `npm run build` | static site in `dist/` |
| `npm run preview` | serve `dist/` |
| `npm run check` | strict type-check |
| `npm test` | Playwright tests. Build first, and run `npx playwright install chromium-headless-shell` once |

Every push to `main` is type-checked, built and tested on GitHub. If all of it passes, the site goes live on GitHub Pages. The address is set as `SITE_URL` in the workflow.

## Architecture

```
src/pages/index.astro     all content, as static HTML
src/data/                 links, skills, real model results, demo recovery data
src/scripts/page.ts       controls (7 kB), loads the particle layer when the page is idle
src/field/
  boot.ts                 picks a grain count, starts the worker
  worker.ts, forms.ts     build every form off the main thread
  figure.ts               the body, made from signed distance functions
  name.ts                 samples the real <h1>
  scroll.ts               scroll position to stage number (GSAP ScrollTrigger)
  field.ts                renderer, physics passes, quality control, context loss
  shaders/place.glsl      where a grain belongs, from scroll alone
  shaders/physics.frag    how far the cursor has pushed it from there
  shaders/grain.*         size, colour, light, keeping text clear
```

- **HTML first.** Without JavaScript, WebGL 2 or with reduced motion, the page shows rendered stills of the same forms.
- **CSS places the particles.** Each form fills an empty element, so responsive layout is ordinary CSS.
- **Text stays readable.** The shader fades grains near text.
- **It adapts.** Fewer grains on small screens, capped pixel ratio, fewer still if frames run long, paused in hidden tabs.

## Other scripts

They need a build and `node scripts/serve.mjs` running, which serves `dist/` on port 4330. They use Metal, so a Mac.

| Script | Purpose |
|---|---|
| `node scripts/stills.mjs` | regenerate the stills, sharing image and screenshot. Build again after |
| `node scripts/review.mjs review` | screenshot every section and transition midpoint at three widths |
| `node scripts/contrast.mjs` | measure text contrast over the live grains |

More: [design](DESIGN.md), [decisions](DECISIONS.md), [content sources](CONTENT.md).

Fonts: Anybody and Instrument Sans, both SIL Open Font License, licences in `src/fonts/`.

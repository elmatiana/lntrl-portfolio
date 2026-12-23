# Analysis workflow

## 1. Detect what you have

```bash
ls /root/portofolio/src          # source present → static analysis (this skill)
curl -sI --max-time 8 https://lntrl.dev | head -3   # live site reachable?
ls /root/portofolio/dist         # prebuilt output for comparison
```

- Source present: use the scripts. Do **not** use REA; it targets shipped artifacts.
- Source missing but `dist/` present: use the `reverse-engineer-anything` skill on the bundle in `dist/_astro/*.js`.
- Live site unreachable (sandbox network): say so, build locally in a copy:

```bash
cp -r /root/portofolio /tmp/portofolio-copy && cd /tmp/portofolio-copy && npm run build && npm run preview -- --port 4399
```

## 2. Reading order (≈15 min)

1. `package.json`, `astro.config.mjs`: stack, site URL.
2. `src/layouts/BaseLayout.astro`: fonts, meta, mounting of `PageTransition` and motion script.
3. `src/pages/index.astro`: section order and every `data-*` hook.
4. `src/data/*.ts`, `src/types/portfolio.ts`: content model (keep it, tests assert on it).
5. `src/styles/global.css`: tokens (`:root`), section blocks (Hero, Ticker, Wife Gallery, Contact).
6. `src/scripts/motion.ts`: start from the exported `initPortfolioMotion` at the bottom; it lists every init in order.
7. `tests/*.test.ts`: what the contract is (string checks on source and built HTML).

## 3. DOM → motion map

For each section, record: selector/hook → init function → trigger (`start/end/scrub/pin`) → properties animated → cost. Example row:

| Hook | Init | Trigger | Animates | Cost |
|---|---|---|---|---|
| `.wife-track` in `#wife` | `initWifeGallery` | center center → `+=totalScroll`, pin, scrub 1 | track `x`, item `rotationZ`/`y`, plane `x/y/rotation` | pin + many tweens |

Use `inventory.mjs` output for the list of hooks; mark hooks that are queried but absent in markup (orphans) such as `data-fade-up`.

## 4. Boot sequence timing

Order matters: loader overlay (`#page-transition`) runs a timeline, dispatches `boot-complete`, and some effects wait for it (`initWaterDrain`) while others hard-code delays (`initEditorialStats`, delay 2.1). Record the total time content stays hidden; the new build must target < 1.2 s.

## 5. Deliverable

A baseline spec (see `examples/lntrl-baseline-spec.md`) containing: structure, tokens, motion inventory, bugs/perf (from `perf-audit.mjs`), asset weights, and the chosen new-motion list with justification.

# Baseline spec: lntrl.dev portfolio (old version)

Produced with `inventory.mjs` + `perf-audit.mjs` on `/root/portofolio`. Static analysis only; **no runtime metrics were measured** (Playwright not installed, live site not probed). Use this as the template and the "before" column.

## 1. Stack and structure

- Astro 5.18, GSAP 3.15 (+ScrollTrigger), Lenis 1.3, vitest 3. Single page, site `https://lntrl.dev`.
- Source: `motion.ts` 1189 lines (22 `init*`), `global.css` 1154 lines, `index.astro` 259 lines, `PageTransition.astro` 265 lines.
- Sections: hero (title, editorial card, skill ticker) → skills → about → wife gallery → playlist → contact → footer.
- Content model: `profile.ts` (name `lntrl`, "Junior Fullstack Developer", Kebumen; 3 skill groups, 15 tools; Spotify embed; contact mailto). Tests assert these values: keep them.

## 2. Design tokens

| Token | Value |
|---|---|
| `--color-black` / `--color-black-soft` | `#000000` / `#0a0a0a` |
| `--color-neon` / `--color-neon-dark` / `--color-pink` | `#FF4D8D` / `#D1196A` / `#ff007a` |
| `--color-text` / `--color-text-muted` | `#ffffff` / `#a1a1aa` |
| Fonts | Anton (display), Space Grotesk (sans), Inter (body), JetBrains Mono (mono) |
| `--content-width` | `min(1400px, calc(100vw - 2rem))` |
| `--ease-brutal` | `cubic-bezier(0.77, 0, 0.175, 1)` |

Signature shapes: `hud-cut` octagon, slanted pink label bar, `<<<<<<  >>>>>>` arrows, corner ticks (`SEC-08`, `SYS-OK`).

## 3. Motion inventory

22 motions, full parameters in `references/motion-catalog.md`. GSAP calls: `to`×26, `set`×13, `timeline`×4, `fromTo`×4, `from`×2, `quickSetter`×1. ScrollTrigger: `create`×7 (3 without a trigger), `scrub`×5, `pin`×2.

DOM hooks: markup uses `data-clip-reveal, data-magnetic, data-parallax, data-playlist, data-reveal, data-skew, data-split-text, data-stat-val, data-text-reveal`; script queries `data-fade-up` which doesn't exist in markup (orphan).

## 4. Findings (perf-audit.mjs: 4 high, 12 medium, 13 low)

| ID | Sev | Finding | Where |
|---|---|---|---|
| AP01 | high | Reduced motion early-return leaves opaque loader overlay → black page | `motion.ts:1155` |
| AP02 | high | `totalScroll` constant used in `() => -totalScroll` (stale after lazy images) | `motion.ts:859` |
| AP03 | high | `createSakura` infinite sway tweens never killed | `motion.ts:952` |
| AP07 | high | feTurbulence attributes updated per frame; canvas loop starts at load | `motion.ts:518, 354` |
| AP04 | med | `gsap.from` without `.js` gating | `motion.ts:208` |
| AP05 | med | `normalizeScroll(true)` with Lenis | `motion.ts:1158` |
| AP06 | med | Lenis own rAF, not `gsap.ticker` | `motion.ts:10` |
| AP08 | med | `gsap.to`/`getBoundingClientRect` in pointermove (magnetic, cursor, tilt, mascot) | `motion.ts:290, 767, 807, 1097` |
| AP10 | med | 4 velocity consumers | `motion.ts:253...` |
| AP12 | med | Blocking Google Fonts, 4 families | `BaseLayout.astro:26` |
| AP09/11/13/14/15 | low | all-anchors magnetic, delay 2.1, asset weight + stray files, 8 backdrop-filters, string-grep tests | various |

(AP08 count may vary with source changes; rerun the script.)

## 5. Weights (snapshot of existing `dist/`, may lag source)

- `index.html` 21.9 KB; CSS 20.9 KB (4.9 KB gz); JS 148.8 KB (**55.1 KB gz**; includes GSAP + ScrollTrigger + Lenis + motion).
- `public/`: 1.7 MB (gallery 5 JPG 1.1 MB, `mascot.png` 322 KB, `insp.jpg` 202 KB unreferenced). Repo clutter: `temp_3d/model.zip` 28 MB, `src/pages/index.astro.save`.

## 6. Decisions for the new version

- Stack: Astro + GSAP + Lenis (unchanged). Identity: unchanged. Content: unchanged.
- Fix AP01-AP15 by design (see `references/build-blueprint.md`).
- Motion plan: choose from `references/scroll-motion-playbook.md`. Default: manga-panel sequencer (signature), velocity type, depth gallery with path-following plane, hud-cut section morph, liquid reveal via cheap canvas.
- Targets: see `references/verification.md`.

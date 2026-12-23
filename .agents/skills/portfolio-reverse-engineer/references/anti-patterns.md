# Anti-patterns found in the old portfolio

Each ID is emitted by `scripts/perf-audit.mjs` and gated by `scripts/check-new-build.mjs`. Format: symptom → cause → fix.

## AP01 Reduced motion leaves the page black (high)
- **Symptom:** user with `prefers-reduced-motion: reduce` sees only a black screen.
- **Cause:** `if (isReduced) return;` exits before the boot timeline that hides `#page-transition` (opaque, `z-index: 10000`) and before hero chars are revealed.
- **Fix:**
```ts
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduced) { document.documentElement.classList.add("no-motion"); return; }
```
```css
.no-motion #page-transition { display: none; }
.no-motion [data-reveal], .no-motion .char { opacity: 1; transform: none; }
```
Better: `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)` so motion toggles live.

## AP02 Stale scroll length (high)
- **Cause:** `const totalScroll = track.scrollWidth - innerWidth` computed once while images are `loading="lazy"`; `x: () => -totalScroll` returns the old constant.
- **Fix:** `x: () => -(track.scrollWidth - innerWidth)`, `end: () => "+=" + (track.scrollWidth - innerWidth)`, `invalidateOnRefresh: true`; give images `width/height` (or `aspect-ratio`), `decoding="async"`, and call `ScrollTrigger.refresh()` on image `decode()` or `load`. Gallery images should be `loading="eager"` or preloaded since they live in a pinned section.

## AP03 Leaked infinite tweens (high)
- **Cause:** `createSakura` adds `repeat: -1` sway tween then `petal.remove()` on complete; the sway tween stays alive on a detached node.
- **Fix:** pool N petals once, drive each with one timeline (`y` linear + `x` sine via `ease`/`modifiers`), recycle on complete. No DOM creation during scroll.

## AP04 Flash of content (medium)
- **Cause:** `gsap.from` applies hidden state only when JS runs.
- **Fix:** `<html class="no-js">` + inline script swapping to `js`; CSS `.js [data-reveal]{opacity:0}`; animate with `gsap.to`. Content stays readable without JS.

## AP05 normalizeScroll + Lenis (medium)
Two layers fight over scroll. Remove `ScrollTrigger.normalizeScroll(true)`; Lenis owns scroll. If iOS URL-bar jitter appears, test `ScrollTrigger.config({ ignoreMobileResize: true })` first.

## AP06 Two animation loops (medium)
```ts
const lenis = new Lenis({ autoRaf: false });
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```

## AP07 Per-frame SVG filter + eager canvas loop (high/medium)
`feTurbulence`+`feDisplacementMap` attributes updated every frame re-rasterize the filter region on CPU; the canvas loop also starts at load though the element is off-screen.
- **Fix:** create the canvas loop inside the ScrollTrigger `onEnter`, stop at completion. Replace the liquid distortion with a small WebGL/2D canvas mask driven by `progress`, or a `clip-path` with a wavy polygon animated by one tween.

## AP08 Pointer handlers (medium)
`gsap.to` per `pointermove` allocates tweens; `getBoundingClientRect` forces layout.
```ts
const qx = gsap.quickTo(cursor, "x", { duration: 0.2, ease: "power3" });
const qy = gsap.quickTo(cursor, "y", { duration: 0.2, ease: "power3" });
addEventListener("pointermove", (e) => { qx(e.clientX); qy(e.clientY); }, { passive: true });
```
Cache element rects on `pointerenter`/`ResizeObserver`.

## AP09 Listeners on every anchor/button (low)
Bind only `[data-magnetic]`; skip when `(pointer: coarse)`.

## AP10 Four velocity consumers (medium)
Create `core/velocity-bus.ts`: one `ScrollTrigger.create({ onUpdate })` or Lenis `scroll` event that publishes a smoothed, clamped velocity; skew, ticker, speed lines, and type effects subscribe.

## AP11 Time-coupled animations (low)
`delay: 2.1` assumes the loader duration. Use one boot timeline or the `boot-complete` event.

## AP12 Blocking Google Fonts (medium)
4 families (Anton, Inter, Space Grotesk, JetBrains Mono) in one blocking stylesheet. Self-host woff2 (Astro `fontsource` or `/public/fonts`), subset Latin, preload display + body, `font-display: swap`, drop unused weights (Inter 400/500/600 → variable or 2 weights).

## AP13 Asset weight and clutter (low/medium)
Gallery JPGs 180-373 KB, `mascot.png` 322 KB used in the loader and peek, `insp.jpg` 202 KB (not referenced in `src/`: verify before deleting), `temp_3d/model.zip` 28 MB, `index.astro.save`. Use Astro `<Image>`/sharp for AVIF+WebP, `srcset`, sizes; mascot as one optimized WebP/AVIF shared by loader and peek.

## AP14 Compositing cost (low)
8 `backdrop-filter` declarations (12-24px blur) and one `mix-blend-mode: difference` cursor. Keep one blurred surface at most, never inside pinned or scrubbed layers.

## AP15 Tests grep source (low)
Add a Playwright smoke test (page loads, sections visible with JS off and with reduced motion, no console errors, gallery end reaches last image). Keep the existing content/SEO unit tests.

## Also noted (not auto-detected)
- Boot loader holds content ≈ 3.5 s (hurts LCP). Target < 1.2 s and let hero text be the LCP element.
- Tween targets are re-queried with CSS selectors many times; cache once per module.
- `data-fade-up` is queried in script but never in markup (`section-heading` carries the effect).

# Motion catalog (old portfolio, `src/scripts/motion.ts`)

Line numbers refer to the file as analyzed (1189 lines). Re-run `scripts/inventory.mjs` if the source changed.

| # | Motion | Function (lines) | Trigger / driver | Parameters |
|---|---|---|---|---|
| 1 | Smooth scroll | `initLenis` (9) | rAF loop | duration 1.5, expo-out easing |
| 2 | Anchor scroll | `initSmoothScroll` (997) | click on `a[href^="#"]` | `lenis.scrollTo`, duration 1.8 |
| 3 | Boot loader + hero chars | `initBootSequence` (27-199) | timeline on load | 3 diagonal panels exit `yPercent -130` (0.95-1.15s, `expo.inOut`); label hold `+=1.3`; scramble `LINATURIAL` every 40 ms; hero lines `WEL/COME/!!!` split into chars with 3 variants (rotate -8 / skewX 18 / scale .4 + `back.out(1.6)`); dispatches `boot-complete` |
| 4 | Fade-up | `initFadeElements` (203) | ScrollTrigger `top 85%` | `gsap.from` y 100, power4.out, 1s; targets `[data-fade-up], .section-heading` |
| 5 | Parallax | `initParallax` (223) | scrub 1 | y 100 → -100 on `[data-parallax]` |
| 6 | Velocity skew + skill panels | `initSkewCards` (246) | `getVelocity` | skewY clamp ±20, decay 0.8s; panels `y150`, stagger .1, `back.out(1.5)` |
| 7 | Magnetic buttons | `initMagneticButtons` (285) | pointermove on every `a, button, [data-magnetic]` | x/y × 0.4, release `elastic.out(1,.4)` |
| 8 | Water drain on intro text | `initWaterDrain` (316-626) | ScrollTrigger once, `top 85%`, after `boot-complete` | Canvas 2D 3 waves + glossy line + bubbles; SVG `feTurbulence`+`feDisplacementMap` scale 35→0; level 0→1.05 in 3.5s |
| 9 | Scramble text | `initScrambleText` (630) | ScrollTrigger `top 90%` | setInterval 30 ms, +1/3 char per tick |
| 10 | Clip reveal | `initClipReveal` (667) | `top 85%` | `inset(100% 0 0 0)` → 0, 1.2s expo.out |
| 11 | Glitch hover | `initGlitchHover` (689) | pointerenter | 4-step x/skew shake |
| 12 | Pinned heading | `initPinnedSection` (706) | `#skills`, ≥1024px | pin heading `top 100px`, `pinSpacing:false` |
| 13 | Skill ticker | `initTicker` (722) | tween + velocity | `xPercent -50`, 10s loop, timeScale ±1; items repeated ×4 in markup |
| 14 | Cursor | `initCursor` (747) | pointermove | `gsap.to` 0.15s each event; iframe trap overlays; `.active` on interactives |
| 15 | Grid parallax | `initGridParallax` (832) | scrub 0.5 | `.hero-grid-lines` y 150 |
| 16 | Wife gallery | `initWifeGallery` (850-927) | pin + scrub 1 on `#wife`, `start: center center`, `end: +=totalScroll` | track `x -totalScroll`; per-item `rotationZ ±4`, `y ±20` (scrub 1.5); paper plane sine path + glitch flakes on velocity; sakura every 300 ms (max 35 desktop / 20 mobile) |
| 17 | Tilt cards | `initWifeGalleryTilt` (1093) | pointermove, ≥1024px | rotateX/Y ≈ ±10°, scale 1.03, perspective 1000 |
| 18 | Speed lines | `initSpeedLines` (1020) | velocity > 2000 | overlay opacity .15; hide < 500 |
| 19 | Impact frame | `initImpactFrame` (1042) | click `.button--primary` | 24-line SVG burst scale .5→1.5, 0.25s |
| 20 | Mascot peek | `initMascotPeek` (1061) | idle 10 s | y 100% → 30% `back.out(1.7)` |
| 21 | Editorial stats | `initEditorialStats` (1132) | `delay: 2.1` | y30 → 0 stagger .12 |
| 22 | Orchestration | `initPortfolioMotion` (1151) | on load | early return on reduced motion; `normalizeScroll(true)`; touch skips magnetic/peek/tilt |

## Static pieces (markup/CSS)

- Loader: [PageTransition.astro](file:///root/portofolio/src/components/PageTransition.astro) (HUD borders, corner ticks `SEC-08`/`SYS-OK`, chevrons, pink label bar, mascot float keyframe).
- Section heading: `<<<<<< eyebrow >>>>>>` arrows (`SectionHeading.astro`).
- Cuts: `.hud-cut` octagonal `clip-path` with 15px corners.
- Sections in order: hero (title + editorial card + ticker) → skills (3 groups) → about → wife (gallery) → playlist (Spotify iframe) → contact (mailto) → footer.

## What to keep as *identity*

HUD `<<< >>>` arrows, slanted pink label bar, `hud-cut` corners, scramble text, glitch micro-motion, mascot, sakura/paper-plane for the wife section, manga impact lines.

## What to replace

Water-drain SVG filter (AP07), per-event `gsap.to` cursor/magnetic (AP08), four velocity listeners (AP10), timing-coupled delays (AP11).

---
name: portfolio-reverse-engineer
description: >-
  Use when the user wants to reverse engineer, analyze, audit, or rebuild the
  Astro/GSAP/Lenis portfolio at ../portofolio (lntrl.dev): extracting its motion
  inventory, design tokens, structure, and real performance bugs, and producing
  a blueprint for a faster version with more complex, unique scroll motion and
  better animation. Not for binary or bundle-only targets (use reverse-engineer-anything).
---

# Portfolio Reverse Engineer (lntrl.dev)

Turns the existing portfolio (`../portofolio`, Astro 5 + GSAP + ScrollTrigger + Lenis, dark/neon-pink HUD-anime look) into a spec, then guides a **new, faster version** in this workspace with richer scroll motion. The old project is **read-only**: never edit, build into, or delete anything there.

Paths below are relative to this skill folder. Default target is `../portofolio` relative to the workspace (`/root/portofolio`).

## Decided constraints

- Keep the stack: **Astro + GSAP + Lenis**. No framework swap. Three.js/WebGL only as a small, lazily-loaded canvas if a pattern truly needs it.
- Keep the identity: black `#000`, neon pink `#FF4D8D` / `#ff007a`, HUD cuts, manga/anime motifs, mascot, Indonesian copy and existing content.
- Improve: performance, scroll motion complexity/uniqueness, animation quality.

## Workflow

1. **Recon.** `node scripts/inventory.mjs /root/portofolio` gives files, `init*` functions, GSAP/ScrollTrigger counts, `data-*` hooks (and orphans), CSS tokens. Read [analysis-workflow.md](references/analysis-workflow.md) for reading order and the DOM-to-motion map.
2. **Audit.** `node scripts/perf-audit.mjs /root/portofolio` lists anti-patterns (AP01-AP15) with file:line. Each ID is explained in [anti-patterns.md](references/anti-patterns.md). Optional runtime: `--runtime <url>` (needs Playwright; skipped cleanly if absent). For the live site, first `curl -sI https://lntrl.dev`; if unreachable, build locally (`npm run build && npm run preview` inside a **copy** of the project) and use that URL.
3. **Spec.** Fill a baseline spec like [lntrl-baseline-spec.md](examples/lntrl-baseline-spec.md). Parameters of every existing motion are in [motion-catalog.md](references/motion-catalog.md).
4. **Redesign motion.** Pick 3-5 patterns from [scroll-motion-playbook.md](references/scroll-motion-playbook.md). Each has DOM, timeline snippet, perf budget, and reduced-motion fallback. Prefer an original combination over copying the old effects.
5. **Build.** Follow [build-blueprint.md](references/build-blueprint.md) in the new project (module layout, one ticker, one velocity bus, lazy section init).
6. **Verify.** `npm run build`, then `node scripts/check-new-build.mjs <newProjectDir>` must exit 0. Walk through [verification.md](references/verification.md) for measurable targets.

## Hard rules

- Content must be visible without JS and with `prefers-reduced-motion`. Hide animated elements only under a `.js` class.
- Only animate `transform`, `opacity`, `clip-path` (and `filter` on small isolated layers). No per-frame SVG filter attribute changes, no layout reads inside pointer/scroll handlers.
- One `gsap.ticker` drives Lenis. No `ScrollTrigger.normalizeScroll`.
- Every infinite tween/loop has an owner that kills it. Pool particles instead of creating DOM per event.
- Any pin/horizontal length is computed in a function and refreshed after images decode.
- Do not copy the old `motion.ts` monolith; port ideas into per-section modules.

## Validation of a step

- Scripts exit 0 and print findings; `check-new-build.mjs` exit code 1 means fix and rerun.
- If a script reports `skipped` for runtime, say so in the report instead of claiming measured performance.

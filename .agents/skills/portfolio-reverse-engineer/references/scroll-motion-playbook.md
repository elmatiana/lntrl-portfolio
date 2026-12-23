# Scroll-motion playbook (GSAP + ScrollTrigger + Lenis)

Goal: scroll motion that is more complex and more distinctive than the old page, while staying inside the perf budget. Choose **3-5** patterns and compose them; one "signature" pattern plus supporting ones.

## Global budget

- Animate only `transform`, `opacity`, `clip-path`. Canvas/WebGL only for one signature effect, lazily loaded.
- ≤ 1 pinned section active at a time; pin only sections whose scroll length is computed in a function.
- ≤ 40 tweens alive per viewport; particles pooled (≤ 30 DOM nodes).
- Every pattern ships a `gsap.matchMedia()` branch: `(prefers-reduced-motion: reduce)` → static final state, `(pointer: coarse)` → lighter variant.
- Subscribe to the shared velocity bus (see build-blueprint) instead of creating new velocity listeners.

## Skeleton for every pattern

```ts
export function initPattern(root: HTMLElement) {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: root, start: "top top", end: () => "+=" + innerHeight * 3, scrub: 0.6, pin: true, invalidateOnRefresh: true },
    });
    // ...build tl...
    return () => tl.kill(); // matchMedia reverts automatically; return for extra cleanup
  });
  return () => mm.revert();
}
```

## Patterns

### 1. Manga panel sequencer (signature candidate)
One pinned stage, 4-6 "panels" revealed by diagonal `clip-path: polygon()` wipes in sequence, each with its own inner parallax layer and a one-frame ink-flash impact (reuse the impact-lines SVG at 0.1s). Scroll = turning pages. Great for About/Skills.
- DOM: `.stage > .panel*N > .layer*3`.
- Timeline: `panel[i]` polygon from `polygon(0 0,0 0,0 100%,0 100%)` to full; inner layers `yPercent` at different rates; next label every `1/N` progress.
- Budget: N clip-paths animate sequentially (never all at once).

### 2. Velocity-aware display type
Giant Anton heading whose `skewX`, `letterSpacing` and `scaleY` react to scroll velocity, with a decay back to rest. One `quickSetter` per property, fed by the velocity bus.
- Cost: negligible; replaces the old velocity skew on cards with something visible on the hero/section titles.

### 3. Horizontal depth gallery (replaces the wife gallery)
Pinned horizontal track with 3 depth layers (far text outline, mid cards, near petals) moving at 0.4× / 1× / 1.6×; each card has `rotateY` driven by its distance from viewport center (`gsap.utils.mapRange`), and a paper-plane following an SVG path with `MotionPathPlugin`.
- Compute lengths in functions; refresh after `img.decode()`.
- Petals: pooled 24 nodes recycled by progress, no timers.

### 4. Scroll-scrubbed HUD scanline
A neon scan line sweeps each section as it enters (`scaleX`/`xPercent`), revealing content beneath via `clip-path: inset()` and swapping scramble text to final (text decode bound to `progress`, no `setInterval`).
- Matches the loader language (ticks, chevrons).

### 5. Section morph via hud-cut
Between sections, a fixed overlay with an octagonal `hud-cut` polygon expands (`clip-path` polygon morph with equal point counts) to the next section's background color, then reverts: transitions without page loads.

### 6. Mascot on a path
Mascot follows a long SVG path down the page (`MotionPath`, `scrub: 1`), pausing near CTA with a squash/stretch from velocity; replaces the idle-timer peek (keep as a fallback easter egg).

### 7. Marquee with inertia
Ticker driven by velocity bus: base speed + `velocity * k`, direction flips on scroll direction, using a single `gsap.ticker` callback and `x` modulo (no duplicate ×4 items; use 2 copies sized to viewport).

### 8. Liquid reveal (cheap replacement of water drain)
A canvas 2D wave mask (3 sine layers) sized to the text block, started only in `onEnter`, level driven by one tween, disposed `onComplete`. No SVG turbulence, no per-frame filter updates.

## Suggested default composition (for this brand)

| Section | Pattern |
|---|---|
| Hero | 2 (velocity type) + 4 (scanline) + 7 (marquee) |
| Skills/About | **1 (manga panels)** as the signature pinned stage |
| Wife | 3 (depth gallery) + 6 (mascot path ends here) |
| Between sections | 5 (hud-cut morph) |
| Intro text | 8 (liquid reveal) |

Present this table to the user and ask which signature pattern they prefer before building.

## Easing and timing language

Keep `--ease-brutal: cubic-bezier(.77,0,.175,1)` for wipes (`CustomEase`-free: `"expo.inOut"` is close), `back.out(1.4-1.7)` for mascot/overshoot, linear for scrub. Scrub values 0.5-1; avoid scrub > 1.5 on pinned stages (feels laggy).

# Verification targets for the new build

Measure against the old build, same machine, same profile. Report numbers or state that they were not measured.

## Static gate

```bash
npm run build
node <skill>/scripts/check-new-build.mjs . --max-asset-kb 400   # must exit 0
npm test
```

## Runtime targets (Chromium, 1440×900 desktop and Moto G Power throttled mobile profile)

| Metric | Target | How |
|---|---|---|
| LCP | < 2.0 s mobile, < 1.2 s desktop | Lighthouse (`npx lighthouse http://127.0.0.1:4321 --preset=desktop`) |
| CLS | < 0.05 | Lighthouse / `perf-audit.mjs --runtime` |
| Long tasks during scripted scroll | none > 50 ms after boot | `perf-audit.mjs --runtime <url>` |
| Frame time while scrolling (p95) | ≤ 20 ms (≈ 50-60 fps) | same |
| Initial JS (gzip) | smaller than old `dist/_astro/*.js` | `ls -l dist/_astro` + gzip -c |
| Total page weight | < 1.0 MB without the Spotify iframe | DevTools network or `du -sh dist` |
| Boot time (content visible) | < 1.2 s | trace |

## Behaviour checks

- JS disabled: all text, links, and images visible; no black overlay.
- `prefers-reduced-motion`: no loader, no pinned scroll-jacking, content readable.
- Resize/rotate while inside the pinned gallery: end of track still reachable; no jump.
- Back/forward and anchor links (`#contact`) land on correct positions after pins.
- Touch device: no magnetic/tilt, lighter particles, no `normalizeScroll`.
- Keyboard: skip link works, focus visible, Tab doesn't get trapped by pinned stage.
- Tab hidden then restored: no animation catch-up burst (`lagSmoothing(0)` with ticker).

## Reporting template

```
Baseline (old): LCP … CLS … long tasks … JS gz … weight …
New build:      LCP … CLS … long tasks … JS gz … weight …
Not measured:   (list, with reason)
Gate: check-new-build.mjs exit code …
```

# Build blueprint for the new version

Target: new Astro project in the workspace (`/root/lntrl`). Same content model and identity as the old site.

## 1. Project setup

```bash
npm create astro@latest . -- --template minimal --typescript strict --no-git --install
npm i gsap lenis
npm i -D vitest cheerio     # keep parity with the old tests
```

Copy (don't link) from the old project: `src/data/profile.ts`, `src/data/site.ts`, `src/types/portfolio.ts`, and the tests `profile-data`, `site-config`, `deploy-config`. Reuse `nginx/lntrl.dev.conf` and README deployment notes. Do not copy `motion.ts`, `temp_3d`, or `*.save`.

## 2. Module layout

```text
src/
  components/    Loader.astro  SectionHeading.astro  Playlist.astro  Gallery.astro ...
  data/ types/   (copied)
  layouts/BaseLayout.astro     # self-hosted fonts, no-js/js class script, loader mount
  pages/index.astro
  styles/        tokens.css  base.css  sections/*.css   # split, not one 1150-line file
  scripts/
    index.ts                   # entry: feature-detect, then lazy-init
    core/
      lenis.ts                 # autoRaf:false, driven by gsap.ticker
      velocity-bus.ts          # one source of scroll velocity
      motion-prefs.ts          # gsap.matchMedia presets: reduce / pointer coarse / desktop
      refresh.ts               # debounced ScrollTrigger.refresh after images decode, fonts ready
    sections/
      boot.ts hero.ts skills.ts about.ts gallery.ts contact.ts
    fx/
      cursor.ts magnetic.ts particles-pool.ts liquid-reveal.ts scramble.ts
```

## 3. Core snippets

```ts
// core/lenis.ts
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function startLenis() {
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ autoRaf: false, duration: 1.2, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
```

```ts
// core/velocity-bus.ts
type Fn = (v: number) => void;
const subs = new Set<Fn>();
let v = 0;
export const onVelocity = (fn: Fn) => (subs.add(fn), () => subs.delete(fn));
export function feedVelocity(raw: number) {      // call from lenis.on("scroll", e => feedVelocity(e.velocity))
  v += (gsap.utils.clamp(-40, 40, raw) - v) * 0.2; // smoothed
  subs.forEach((f) => f(v));
}
```

```ts
// scripts/index.ts — lazy per-section init
const lazy = (sel: string, load: () => Promise<{ init: (el: HTMLElement) => () => void }>) => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    (await load()).init(el);
  }, { rootMargin: "100% 0px" });
  io.observe(el);
};
lazy("#wife", () => import("./sections/gallery"));
```

Pinned sections still need their trigger created early enough to reserve pin spacing: init them on `requestIdleCallback` after boot, not on intersection.

## 4. Markup/CSS rules

```html
<html lang="en" class="no-js">
<script is:inline>document.documentElement.classList.replace("no-js","js")</script>
```
```css
.js [data-reveal] { opacity: 0; }                    /* hidden only when JS runs */
.no-motion #loader, .no-js #loader { display: none; }
```
- Split `global.css` into tokens/base/sections; keep the token names (`--color-neon`, `--ease-brutal`, ...).
- Images through Astro `<Image>` (AVIF/WebP, `width/height`, `sizes`); gallery sources downsized to ≤ 1600px wide, ≤ 150 KB each.
- Fonts: self-host woff2, preload Anton + Space Grotesk, `font-display: swap`.
- Spotify iframe `loading="lazy"`, wrapped with a facade (click to load) to avoid third-party cost.

## 5. Boot loader redesign

Keep the HUD look (borders, ticks, chevrons, pink bar, mascot) but run it as **one timeline ≤ 1.2 s**, start hero text reveal in parallel at 60%, and unblock with `boot-complete`. No fixed hold. Skip the loader entirely on repeat visits (`sessionStorage`) and when reduced motion/no-JS.

## 6. Tests

- Keep content/SEO unit tests from the old project.
- Add Playwright smoke tests: sections present with JS disabled; reduced-motion shows content and no overlay; no console errors; last gallery image reachable.

## 7. Order of work

1. Static page with all content + styles, no motion → verify no-JS.
2. Core (Lenis, ticker, velocity bus, prefs).
3. Loader + hero.
4. Signature pattern (agreed with user).
5. Remaining sections.
6. Perf pass, `check-new-build.mjs`, Lighthouse.

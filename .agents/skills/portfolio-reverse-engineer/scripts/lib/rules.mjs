// Static anti-pattern rules. Each finding maps to a section in references/anti-patterns.md.
import { existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { walk, readText, rel, splitFunctions, lineOf, IGNORE_DIRS } from "./common.mjs";

const SEV_ORDER = { high: 0, medium: 1, low: 2 };

/** @returns {Array<{id:string,severity:string,title:string,file:string,line:number,detail:string}>} */
export function scanProject(root) {
  const findings = [];
  const add = (id, severity, title, file, line, detail = "") =>
    findings.push({ id, severity, title, file: file ? rel(root, file) : "-", line: line ?? 0, detail });

  const srcDir = join(root, "src");
  const tsFiles = walk(srcDir, { exts: [".ts", ".js", ".mjs"] });
  const astroFiles = walk(srcDir, { exts: [".astro", ".html"] });
  const cssFiles = walk(srcDir, { exts: [".css", ".scss"] });
  const allSrc = [...tsFiles, ...astroFiles, ...cssFiles];
  const srcText = allSrc.map((f) => readText(f)).join("\n");
  const hasOverlay = /id=["']page-transition["']/.test(srcText);

  /* AP01 — reduced motion returns early with no functional fallback */
  const hasFallback = /no-motion|reduced-motion-fallback|data-reduced|classList\.add\(["']reduce/.test(srcText);
  for (const f of tsFiles) {
    const text = readText(f);
    const decl = /(?:const|let)\s+(\w+)\s*=\s*window\.matchMedia\(\s*["'`]\(prefers-reduced-motion/.exec(text);
    if (!decl) continue;
    const v = decl[1];
    const m = new RegExp(`if\\s*\\(\\s*${v}\\s*\\)\\s*return\\s*;`).exec(text);
    if (m && !hasFallback) {
      add(
        "AP01",
        hasOverlay ? "high" : "medium",
        hasOverlay
          ? "Reduced-motion early return leaves the opaque page-transition overlay on screen"
          : "Reduced-motion early return has no functional fallback",
        f,
        lineOf(text, m.index),
        "Return before any hidden-state setup, but add a no-motion class that shows all content and hides overlays via CSS."
      );
    }
  }

  /* AP02 — scroll length measured once (stale after lazy images load) */
  for (const f of tsFiles) {
    const text = readText(f);
    for (const fn of splitFunctions(text)) {
      const re = /(?:const|let)\s+(\w+)\s*=\s*[^;\n]*scrollWidth[^;\n]*;/g;
      let m;
      while ((m = re.exec(fn.body))) {
        const v = m[1];
        const useRe = new RegExp(`=>[^\\n]*\\b${v}\\b`);
        const after = fn.body.slice(m.index + m[0].length);
        const lines = after.split("\n").filter((l) => useRe.test(l) && !/scrollWidth/.test(l));
        if (lines.length) {
          add(
            "AP02",
            "high",
            `\`${v}\` is measured once but reused inside function-based values (stale after image load/resize)`,
            f,
            fn.start + fn.body.slice(0, m.index).split("\n").length - 1,
            "Compute inside the function (`() => -(track.scrollWidth - innerWidth)`) and call ScrollTrigger.refresh() after images decode."
          );
        }
      }
    }
  }

  /* AP03 — infinite tween on removed DOM without kill */
  for (const f of tsFiles) {
    const text = readText(f);
    for (const fn of splitFunctions(text)) {
      if (/repeat:\s*-1/.test(fn.body) && /\.remove\(\)/.test(fn.body) && !/\.kill\(/.test(fn.body)) {
        add(
          "AP03",
          "high",
          `\`${fn.name}\` creates repeat:-1 tweens on elements it later removes, never killed`,
          f,
          fn.start,
          "Keep a reference and kill in onComplete, or use a pooled element and a single timeline."
        );
      }
    }
  }

  /* AP04 — gsap.from + scrollTrigger leaves content visible before JS (FOUC) */
  for (const f of tsFiles) {
    const text = readText(f);
    const re = /gsap\.from\(/g;
    let m;
    let count = 0;
    let first = 0;
    while ((m = re.exec(text))) {
      count++;
      if (!first) first = lineOf(text, m.index);
    }
    if (count && !/(?:no-js|js-ready|classList\.add\(["']js)/.test(srcText)) {
      add(
        "AP04",
        "medium",
        `${count} gsap.from() call(s) with no .js/.no-js gating: content flashes before JS runs`,
        f,
        first,
        "Hide with CSS under `.js` only, reveal via GSAP, and keep content visible without JS."
      );
    }
  }

  /* AP05 — normalizeScroll together with Lenis */
  for (const f of tsFiles) {
    const text = readText(f);
    const m = /ScrollTrigger\.normalizeScroll\(\s*true/.exec(text);
    if (m && /new Lenis/.test(srcText)) {
      add("AP05", "medium", "normalizeScroll(true) combined with Lenis (two scroll interceptors)", f, lineOf(text, m.index),
        "Drop normalizeScroll; Lenis already owns smoothing. Use syncTouch only if needed.");
    }
  }

  /* AP06 — Lenis on its own rAF loop instead of gsap.ticker */
  for (const f of tsFiles) {
    const text = readText(f);
    const m = /new Lenis\(/.exec(text);
    if (m && /requestAnimationFrame\(\s*raf\s*\)/.test(text) && !/gsap\.ticker\.add/.test(text)) {
      add("AP06", "medium", "Lenis runs its own requestAnimationFrame loop beside gsap.ticker", f, lineOf(text, m.index),
        "gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);");
    }
  }

  /* AP07 — continuously animated SVG turbulence/displacement filter */
  for (const f of tsFiles) {
    const text = readText(f);
    const m = /setAttribute\(\s*["']baseFrequency["']/.exec(text);
    if (m) {
      add("AP07", "high", "feTurbulence/feDisplacementMap attributes updated every frame (CPU-heavy filter)", f, lineOf(text, m.index),
        "Replace with a pre-rendered displacement texture, a small canvas/WebGL shader, or clip-path/transform tricks.");
    }
    const loop = /animating\s*=\s*true/.exec(text);
    if (loop && /requestAnimationFrame\(\s*render\s*\)/.test(text)) {
      add("AP07", "medium", "Canvas render loop starts at init, before the element is visible", f, lineOf(text, loop.index),
        "Start the loop in a ScrollTrigger onEnter and stop it onLeave/complete.");
    }
  }

  /* AP08 — pointer/scroll handlers doing gsap.to or layout reads */
  for (const f of tsFiles) {
    const lines = readText(f).split("\n");
    lines.forEach((line, i) => {
      if (!/addEventListener\(\s*["']pointermove["']/.test(line)) return;
      // Scope the window to this handler: stop at the next listener/function/section divider.
      let end = i + 1;
      while (end < lines.length && end < i + 40 && !/addEventListener\(|^\s*function\s|^\/\*|^}\s*$/.test(lines[end])) end++;
      const win = lines.slice(i, end).join("\n");
      if (/gsap\.to\(/.test(win)) {
        add("AP08", "medium", "gsap.to() created on every pointermove (use gsap.quickTo)", f, i + 1,
          "const qx = gsap.quickTo(el, 'x', {duration: .2, ease: 'power3'}); qx(value);");
      }
      if (/getBoundingClientRect\(/.test(win)) {
        add("AP08", "medium", "getBoundingClientRect() read inside pointermove handler", f, i + 1,
          "Cache the rect on pointerenter/resize and reuse it.");
      }
    });
  }

  /* AP09 — magnetic effect bound to every anchor/button */
  for (const f of tsFiles) {
    const text = readText(f);
    const m = /toArray<[^>]*>\(\s*["']a,\s*button/.exec(text);
    if (m) {
      add("AP09", "low", "Interaction listeners bound to every `a, button` on the page", f, lineOf(text, m.index),
        "Bind only [data-magnetic]; skip touch devices and reduced motion.");
    }
  }

  /* AP10 — several independent velocity listeners */
  for (const f of tsFiles) {
    const text = readText(f);
    const hits = [...text.matchAll(/getVelocity\(\)/g)];
    if (hits.length >= 2) {
      add("AP10", "medium", `${hits.length} separate getVelocity() consumers (one ScrollTrigger.onUpdate each)`, f,
        lineOf(text, hits[0].index), "Create one velocity bus and let skew/ticker/speed-lines subscribe to it.");
    }
  }

  /* AP11 — hard-coded delays that wait for another animation */
  for (const f of tsFiles) {
    const text = readText(f);
    const re = /delay:\s*(\d+(?:\.\d+)?)/g;
    let m;
    while ((m = re.exec(text))) {
      const lineText = text.slice(text.lastIndexOf("\n", m.index) + 1, text.indexOf("\n", m.index));
      if (parseFloat(m[1]) >= 1 && !/Math\.random/.test(lineText)) {
        add("AP11", "low", `Hard-coded delay: ${m[1]} (couples one animation to another by timing)`, f, lineOf(text, m.index),
          "Listen for a boot-complete event or place both on one timeline.");
      }
    }
  }

  /* AP12 — render-blocking external fonts */
  for (const f of astroFiles) {
    const text = readText(f);
    const m = /<link[^>]+href=["'][^"']*fonts\.googleapis\.com\/css/.exec(text);
    if (m) {
      add("AP12", "medium", "Render-blocking Google Fonts stylesheet (not self-hosted or subset)", f, lineOf(text, m.index),
        "Self-host woff2, subset to used glyphs, preload the display font, font-display: swap.");
    }
  }

  /* AP13 — heavy / stray assets */
  const publicDir = join(root, "public");
  for (const f of walk(publicDir)) {
    const size = statSync(f).size;
    if (size > 150 * 1024) {
      add("AP13", size > 400 * 1024 ? "medium" : "low",
        `Large shipped asset: ${(size / 1024).toFixed(0)} KB`, f, 0, "Convert to AVIF/WebP, add srcset/sizes, resize to display size.");
    }
  }
  for (const name of readdirSync(root)) {
    if (IGNORE_DIRS.has(name)) continue;
    const full = join(root, name);
    const files = statSync(full).isDirectory() ? walk(full) : [full];
    for (const f of files) {
      const size = statSync(f).size;
      if (/\.(save|bak|orig|zip)$/i.test(f) || size > 5 * 1024 * 1024) {
        if (f.startsWith(publicDir)) continue;
        add("AP13", "low", `Stray/large file in repo: ${(size / 1024).toFixed(0)} KB`, f, 0, "Move out of the repo or .gitignore it.");
      }
    }
  }
  /* AP14 — costly compositing in CSS */
  for (const f of cssFiles) {
    const text = readText(f);
    const bf = [...text.matchAll(/backdrop-filter:/g)];
    if (bf.length >= 2) {
      add("AP14", "low", `${bf.length} backdrop-filter declarations`, f, lineOf(text, bf[0].index),
        "Keep at most one, never on elements animated by scroll; use a flat translucent color instead.");
    }
    const mb = /mix-blend-mode:/.exec(text);
    if (mb) {
      add("AP14", "low", "mix-blend-mode present (forces extra compositing layer)", f, lineOf(text, mb.index),
        "Fine for a single small cursor; avoid on large or scrolling layers.");
    }
  }

  /* AP15 — tests only grep source strings */
  const testDir = join(root, "tests");
  for (const f of walk(testDir, { exts: [".ts", ".js", ".mjs"] })) {
    const text = readText(f);
    if (/readFileSync\([^)]*src\//.test(text) && /toContain\(/.test(text) && !/playwright|page\.goto/.test(text)) {
      add("AP15", "low", "Tests assert source-code strings, not runtime behaviour", f, 0,
        "Add a Playwright smoke test: loads, content visible, no console errors, reduced-motion path works.");
    }
  }

  findings.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || a.id.localeCompare(b.id));
  return findings;
}

export function distAssetReport(root, limit = 400 * 1024) {
  const dist = join(root, "dist");
  if (!existsSync(dist)) return { exists: false, total: 0, big: [] };
  let total = 0;
  const big = [];
  for (const f of walk(dist, { ignore: new Set() })) {
    const s = statSync(f).size;
    total += s;
    if (s > limit) big.push({ file: rel(root, f), size: s });
  }
  return { exists: true, total, big };
}

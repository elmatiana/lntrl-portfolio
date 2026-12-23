#!/usr/bin/env node
// Static (and optional runtime) performance/bug audit of an Astro+GSAP portfolio. Read-only.
// Usage: node perf-audit.mjs [projectDir=../portofolio] [--json] [--runtime <url>]
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs, resolveRoot, humanSize, walk, rel } from "./lib/common.mjs";
import { scanProject, distAssetReport } from "./lib/rules.mjs";

const args = parseArgs(process.argv.slice(2));
const root = resolveRoot(args._[0]);
const findings = scanProject(root);
const dist = distAssetReport(root);

const publicFiles = walk(join(root, "public"))
  .map((f) => ({ file: rel(root, f), size: statSync(f).size }))
  .sort((a, b) => b.size - a.size);

async function runtimeProbe(url) {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    return { skipped: "playwright not installed (optional). Run `npx playwright install chromium` and `npm i -D playwright` to enable." };
  }
  let browser;
  try {
    browser = await chromium
      .launch({ channel: "chromium", headless: true })
      .catch(() => chromium.launch({ headless: true }));
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(() => {
      window.__perf = { long: 0, longMs: 0, cls: 0, lcp: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__perf.long++; window.__perf.longMs += e.duration; })).observe({ type: "longtask", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__perf.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__perf.lcp = e.startTime; })).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(4500);
    const loadLcp = await page.evaluate(() => Math.round(window.__perf.lcp));
    const frames = await page.evaluate(async () => {
      const deltas = [];
      let last = performance.now();
      let running = true;
      const tick = (t) => { deltas.push(t - last); last = t; if (running) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const total = document.documentElement.scrollHeight - innerHeight;
      for (let y = 0; y <= total; y += 40) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 16)); }
      running = false;
      deltas.sort((a, b) => a - b);
      const p = (q) => deltas[Math.min(deltas.length - 1, Math.floor(deltas.length * q))] ?? 0;
      return { frames: deltas.length, p50: Number(p(0.5).toFixed(1)), p95: Number(p(0.95).toFixed(1)), worst: Number((deltas[deltas.length - 1] ?? 0).toFixed(1)) };
    });
    const perf = await page.evaluate(() => window.__perf);
    return { url, frames, long: perf.long, longMs: Math.round(perf.longMs), cls: Number(perf.cls.toFixed(4)), lcp: loadLcp };
  } catch (e) {
    return { skipped: `runtime probe failed: ${e.message}` };
  } finally {
    if (browser) await browser.close();
  }
}

const runtime = args.runtime ? await runtimeProbe(String(args.runtime)) : null;

if (args.json) {
  console.log(JSON.stringify({ root, findings, dist, publicFiles: publicFiles.slice(0, 15), runtime }, null, 2));
  process.exit(0);
}

const counts = { high: 0, medium: 0, low: 0 };
findings.forEach((f) => counts[f.severity]++);
console.log(`# Performance & bug audit — ${root}\n`);
console.log(`Findings: **${counts.high} high**, ${counts.medium} medium, ${counts.low} low\n`);
console.log("| Sev | ID | Finding | Location |\n|---|---|---|---|");
for (const f of findings) {
  const loc = f.line ? `${f.file}:${f.line}` : f.file;
  console.log(`| ${f.severity} | ${f.id} | ${f.title} | \`${loc}\` |`);
}
console.log("\n## Fix hints\n");
const seenHints = new Set();
for (const f of findings.filter((x) => x.detail)) {
  const key = `${f.id}|${f.detail}`;
  if (seenHints.has(key)) continue;
  seenHints.add(key);
  console.log(`- **${f.id}** ${f.detail}`);
}

console.log("\n## Assets\n");
console.log(`public/ top files: ${publicFiles.slice(0, 6).map((a) => `${a.file} (${humanSize(a.size)})`).join(", ") || "none"}`);
console.log(dist.exists ? `dist/ total: ${humanSize(dist.total)}` : "dist/ not built");

if (runtime) {
  console.log("\n## Runtime\n");
  console.log("```json\n" + JSON.stringify(runtime, null, 2) + "\n```");
} else {
  console.log("\n(Runtime probe skipped. Pass `--runtime <url>` with a running preview/live URL.)");
}

#!/usr/bin/env node
// Inventory of motion, DOM hooks, and CSS tokens in an Astro+GSAP project. Read-only.
// Usage: node inventory.mjs [projectDir=../portofolio] [--json]
import { join } from "node:path";
import { parseArgs, resolveRoot, walk, readText, rel, splitFunctions, lineOf } from "./lib/common.mjs";

const args = parseArgs(process.argv.slice(2));
const root = resolveRoot(args._[0]);
const src = join(root, "src");

const ts = walk(src, { exts: [".ts", ".js", ".mjs"] });
const astro = walk(src, { exts: [".astro", ".html"] });
const css = walk(src, { exts: [".css", ".scss"] });

const inv = {
  root,
  initFunctions: [],
  gsapCalls: {},
  scrollTriggers: { create: 0, scrub: 0, pin: 0, withoutTrigger: 0 },
  dataHooks: { usedInMarkup: [], queriedInScript: [], orphanQueries: [], unusedMarkup: [] },
  css: { tokens: [], keyframes: [], willChange: 0, backdropFilter: 0, mixBlend: 0, lines: 0 },
  files: [],
};

for (const f of ts) {
  const text = readText(f);
  inv.files.push({ file: rel(root, f), lines: text.replace(/\n$/, "").split("\n").length });
  for (const fn of splitFunctions(text)) {
    if (/^init/.test(fn.name)) inv.initFunctions.push({ name: fn.name, file: rel(root, f), line: fn.start, lines: fn.lines, exported: fn.exported });
  }
  for (const m of text.matchAll(/gsap\.(to|from|fromTo|set|timeline|quickSetter|quickTo|matchMedia)\(/g)) {
    inv.gsapCalls[m[1]] = (inv.gsapCalls[m[1]] ?? 0) + 1;
  }
  inv.scrollTriggers.create += (text.match(/ScrollTrigger\.create\(/g) ?? []).length;
  inv.scrollTriggers.scrub += (text.match(/scrub:/g) ?? []).length;
  inv.scrollTriggers.pin += (text.match(/pin:/g) ?? []).length;
  for (const m of text.matchAll(/ScrollTrigger\.create\(\{\s*\n?\s*(?!trigger)/g)) {
    const chunk = text.slice(m.index, m.index + 160);
    if (!/trigger:/.test(chunk)) inv.scrollTriggers.withoutTrigger++;
  }
}

const markup = new Set();
const queried = new Set();
for (const f of astro) for (const m of readText(f).matchAll(/\b(data-[a-z][a-z0-9-]*)/g)) markup.add(m[1]);
for (const f of ts) for (const m of readText(f).matchAll(/\[(data-[a-z][a-z0-9-]*)/g)) queried.add(m[1]);
inv.dataHooks.usedInMarkup = [...markup].sort();
inv.dataHooks.queriedInScript = [...queried].sort();
inv.dataHooks.orphanQueries = [...queried].filter((x) => !markup.has(x)).sort();
inv.dataHooks.unusedMarkup = [...markup].filter((x) => !queried.has(x)).sort();

const tokens = new Set();
const keyframes = new Set();
for (const f of [...css, ...astro]) {
  const text = readText(f);
  if (css.includes(f)) inv.css.lines += text.replace(/\n$/, "").split("\n").length;
  for (const m of text.matchAll(/^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/gim)) tokens.add(`${m[1]}: ${m[2].trim()}`);
  for (const m of text.matchAll(/@keyframes\s+([\w-]+)/g)) keyframes.add(m[1]);
  inv.css.willChange += (text.match(/will-change:/g) ?? []).length;
  inv.css.backdropFilter += (text.match(/backdrop-filter:/g) ?? []).length;
  inv.css.mixBlend += (text.match(/mix-blend-mode:/g) ?? []).length;
}
inv.css.tokens = [...tokens];
inv.css.keyframes = [...keyframes];

if (args.json) {
  console.log(JSON.stringify(inv, null, 2));
  process.exit(0);
}

console.log(`# Inventory — ${root}\n`);
console.log("## Files\n");
inv.files.sort((a, b) => b.lines - a.lines).forEach((f) => console.log(`- ${f.file}: ${f.lines} lines`));
console.log(`- (CSS total: ${inv.css.lines} lines)\n`);
console.log(`## init* functions (${inv.initFunctions.length})\n`);
console.log("| Function | Location | Lines |\n|---|---|---|");
inv.initFunctions.forEach((f) => console.log(`| ${f.name}${f.exported ? " (exported)" : ""} | ${f.file}:${f.line} | ${f.lines} |`));
console.log("\n## GSAP / ScrollTrigger\n");
console.log("gsap calls: " + (Object.entries(inv.gsapCalls).map(([k, v]) => `${k}×${v}`).join(", ") || "none"));
console.log(`ScrollTrigger: create×${inv.scrollTriggers.create} (without trigger×${inv.scrollTriggers.withoutTrigger}), scrub×${inv.scrollTriggers.scrub}, pin×${inv.scrollTriggers.pin}`);
console.log("\n## data-* hooks\n");
console.log(`markup: ${inv.dataHooks.usedInMarkup.join(", ") || "none"}`);
console.log(`queried by script: ${inv.dataHooks.queriedInScript.join(", ") || "none"}`);
console.log(`orphan queries (script, no markup): ${inv.dataHooks.orphanQueries.join(", ") || "none"}`);
console.log(`markup-only (no script query): ${inv.dataHooks.unusedMarkup.join(", ") || "none"}`);
console.log("\n## CSS\n");
console.log(`keyframes: ${inv.css.keyframes.join(", ") || "none"}`);
console.log(`will-change×${inv.css.willChange}, backdrop-filter×${inv.css.backdropFilter}, mix-blend-mode×${inv.css.mixBlend}`);
console.log("\nTokens:");
inv.css.tokens.forEach((t) => console.log(`- ${t}`));

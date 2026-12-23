#!/usr/bin/env node
// Quality gate for the NEW portfolio build. Exits 1 if any medium/high anti-pattern or contract check fails.
// Usage: node check-new-build.mjs <newProjectDir> [--require "text1,text2"] [--max-asset-kb 400]
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parseArgs, resolveRoot, walk, readText, humanSize } from "./lib/common.mjs";
import { scanProject, distAssetReport } from "./lib/rules.mjs";

const args = parseArgs(process.argv.slice(2));
if (!args._[0]) {
  console.error("Usage: node check-new-build.mjs <newProjectDir> [--require a,b] [--max-asset-kb N]");
  process.exit(2);
}
const root = resolveRoot(args._[0]);
const maxKb = Number(args["max-asset-kb"] ?? 400);
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok, detail });

// 1. Anti-patterns (static)
const findings = scanProject(root);
const blocking = findings.filter((f) => f.severity !== "low");
check("No medium/high anti-patterns", blocking.length === 0,
  blocking.map((f) => `${f.id} ${f.file}:${f.line} ${f.title}`).join("\n    "));

// 2. Functional reduced-motion path
const srcFiles = walk(join(root, "src"), { exts: [".ts", ".js", ".mjs", ".css", ".astro"] });
const srcText = srcFiles.map(readText).join("\n");
check("prefers-reduced-motion is handled", /prefers-reduced-motion/.test(srcText));
check("No-JS / content-visible fallback present", /\bno-js\b|js-ready|<noscript|(^|[\s,}])\.js\s+[.\[#a-z]/m.test(srcText),
  "Add a `no-js` class on <html> removed by an inline script, and hide animated elements only under `.js`.");

// 3. Built output contract
const indexPath = join(root, "dist", "index.html");
if (!existsSync(indexPath)) {
  check("dist/index.html exists (run the build first)", false);
} else {
  const html = readText(indexPath);
  const required = ["lntrl", "Junior Fullstack Developer", 'id="skills"', 'id="about"', 'id="contact"',
    ...(args.require ? String(args.require).split(",") : [])];
  for (const needle of required) check(`dist contains ${needle}`, html.includes(needle));
  check("No render-blocking Google Fonts in dist", !/fonts\.googleapis\.com\/css/.test(html));
  const rep = distAssetReport(root, maxKb * 1024);
  check(`No dist asset over ${maxKb} KB (dist total ${humanSize(rep.total)})`, rep.big.length === 0,
    rep.big.map((b) => `${b.file} ${humanSize(b.size)}`).join("\n    "));
}

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${!r.ok && r.detail ? "\n    " + r.detail : ""}`);
}
const lows = findings.filter((f) => f.severity === "low");
if (lows.length) console.log(`\n(${lows.length} low-severity warning(s); run perf-audit.mjs for details)`);
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);

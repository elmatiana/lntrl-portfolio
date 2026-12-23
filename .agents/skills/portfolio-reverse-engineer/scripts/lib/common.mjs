// Shared helpers for portfolio-reverse-engineer scripts. Read-only, no dependencies.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, extname } from "node:path";

export const IGNORE_DIRS = new Set(["node_modules", "dist", ".astro", ".git", ".vercel", ".netlify"]);

/** Recursively list files under `dir`, skipping build/vendor folders. */
export function walk(dir, { exts = null, ignore = IGNORE_DIRS } = {}) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (ignore.has(name)) continue;
    const full = join(dir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) out.push(...walk(full, { exts, ignore }));
    else if (!exts || exts.includes(extname(name))) out.push(full);
  }
  return out;
}

export function readText(file) {
  return readFileSync(file, "utf8");
}

export function rel(root, file) {
  return relative(root, file) || file;
}

export function resolveRoot(arg) {
  const root = resolve(arg ?? "../portofolio");
  if (!existsSync(join(root, "package.json"))) {
    console.error(`[error] ${root} does not look like a project (no package.json).`);
    process.exit(2);
  }
  return root;
}

export function humanSize(bytes) {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

/** 1-based line number of a character offset. */
export function lineOf(text, index) {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

/**
 * Split a TS/JS file into top-level functions.
 * A function starts at `^(export )?function name(` and ends at the next line that is exactly `}`.
 */
export function splitFunctions(text) {
  const lines = text.split(/\r?\n/);
  const fns = [];
  let cur = null;
  lines.forEach((line, i) => {
    const m = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/.exec(line);
    if (m && !cur) cur = { name: m[1], start: i + 1, exported: line.startsWith("export") };
    if (cur && /^}\s*$/.test(line)) {
      cur.end = i + 1;
      cur.lines = cur.end - cur.start + 1;
      cur.body = lines.slice(cur.start - 1, cur.end).join("\n");
      fns.push(cur);
      cur = null;
    }
  });
  return fns;
}

export function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else args[key] = true;
    } else args._.push(a);
  }
  return args;
}

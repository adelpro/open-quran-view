import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "superpowers" || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

const files = [join(ROOT, "README.md"), ...walk(join(ROOT, "docs"))];
const failures = [];
let checked = 0;
const linkRe = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(linkRe)) {
    let target = match[1].trim();
    if (!target) continue;
    if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1);
    if (/^(https?:|mailto:|data:|#)/i.test(target)) continue;
    target = target.replace(/#.*$/, "");
    if (!target) continue;
    let decoded = target;
    try {
      decoded = decodeURIComponent(target);
    } catch {
      // keep raw target when percent-encoding is malformed
    }
    checked++;
    const resolved = decoded.startsWith("/")
      ? join(ROOT, decoded.slice(1))
      : resolve(dirname(file), decoded);
    if (!existsSync(resolved)) {
      failures.push(`${relative(ROOT, file)}: ${target} -> ${relative(ROOT, resolved)}`);
    }
  }
}

if (failures.length) {
  console.error("Broken relative links:");
  for (const failure of failures) console.error("  " + failure);
  console.error(`FAIL: ${failures.length} broken of ${checked} links checked`);
  process.exitCode = 1;
} else {
  console.log(`OK: ${checked} links checked`);
}

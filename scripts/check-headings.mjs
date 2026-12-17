#!/usr/bin/env node
/*
 * Heading-spacing guard (no browser needed).
 *
 * Reads built HTML (default dist/index.html, or argv[2]) and fails (exit 1) if:
 *  1. any h1/h2 containing a .hl span has a letter/digit directly adjacent
 *     across a tag boundary with no whitespace text node between them in the
 *     raw HTML (the "Whattravellerssay" glue bug), or
 *  2. the home FAQ heading's visible text or .sr text does not equal the
 *     single-spaced expected string built from the faqTitleA/B/C copy slots.
 *
 * Prints PASS/FAIL per heading. Usage: node scripts/check-headings.mjs [html]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const htmlPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(root, "dist", "index.html");

if (!fs.existsSync(htmlPath)) {
  console.error(`FAIL: built HTML not found at ${htmlPath} (run npm run build first)`);
  process.exit(1);
}
const html = fs.readFileSync(htmlPath, "utf8");

const stripSr = (block) => block.replace(/<span class="sr"[\s\S]*?<\/span>/g, "");
const textOf = (block) =>
  stripSr(block)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

function glued(block) {
  // Visible part only (drop .sr), then walk alternating text/tag tokens.
  const vis = stripSr(block);
  const tokens = vis.split(/(<[^>]*>)/g);
  let lastText = "";
  for (let i = 0; i < tokens.length; i += 2) {
    const chunk = tokens[i] ?? "";
    if (chunk === "") continue;
    if (/[A-Za-zÄÖÜäöüß0-9]$/.test(lastText) && /^[A-Za-zÄÖÜäöüß0-9]/.test(chunk)) {
      return { before: lastText, after: chunk };
    }
    lastText = chunk;
  }
  return null;
}

let failures = 0;
const headingRe = /<h[12]\b[^>]*>[\s\S]*?<\/h[12]>/g;
const headings = [...html.matchAll(headingRe)].map((m) => m[0]);
const hlHeadings = headings.filter((h) => h.includes('class="hl"'));
console.log(`Checking ${hlHeadings.length} h1/h2 heading(s) with .hl in ${path.relative(root, htmlPath)}`);

for (const h of hlHeadings) {
  const label = textOf(h).slice(0, 60) || "(empty)";
  const bad = glued(h);
  if (bad) {
    failures++;
    console.log(`FAIL heading "${label}…": words glued across tag boundary ("${bad.before.slice(-12)}" + "${bad.after.slice(0, 12)}")`);
  } else {
    console.log(`PASS heading "${label}"`);
  }
}
if (hlHeadings.length === 0) {
  failures++;
  console.log("FAIL: no .hl headings found (wrong file or stale build?)");
}

// FAQ expected text from copy slots, single-spaced.
let expectedFaq = null;
try {
  const client = JSON.parse(fs.readFileSync(path.join(root, "clients", "dream-trips.json"), "utf8"));
  const c = client.copy ?? {};
  expectedFaq = `${c.faqTitleA} ${c.faqTitleB} ${c.faqTitleC}`.replace(/\s+/g, " ").trim();
} catch {
  expectedFaq = "Questions travellers ask about the trips";
}
const faqBlock = headings.find((h) => h.includes("faq-seg-title"));
if (!faqBlock) {
  console.log("SKIP FAQ assert: no segmented FAQ heading on this page");
}
const faqSr2 = faqBlock?.match(/<span class="sr"[^>]*>([\s\S]*?)<\/span>/)?.[1]?.replace(/\s+/g, " ").trim();
const faqVisible2 = faqBlock ? textOf(faqBlock) : null;
if (faqBlock && faqVisible2 === expectedFaq && faqSr2 === expectedFaq) {
  console.log(`PASS FAQ heading sr/visible == "${expectedFaq}"`);
} else if (faqBlock) {
  failures++;
  console.log(`FAIL FAQ heading: expected "${expectedFaq}", visible="${faqVisible2}", sr="${faqSr2}"`);
}
console.log(failures === 0 ? "ALL HEADINGS PASS" : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);

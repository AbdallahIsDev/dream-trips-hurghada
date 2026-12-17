#!/usr/bin/env node
/**
 * Skill wrapper for optimize-images.
 *
 * The implementation lives in the project's scripts/optimize-images.mjs
 * (its ad-hoc, per-file mode). This wrapper finds that project script —
 * from the current directory upward, or relative to this skill folder —
 * and runs it with the same arguments, so both entry points behave
 * identically:
 *
 *   node scripts/optimize-images.mjs --out <dir> <paths...>
 *   node .opencode/skills/optimize-images/scripts/optimize-images.mjs --out <dir> <paths...>
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const candidates = [];
for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
  candidates.push(dir);
  if (path.dirname(dir) === dir) break;
}
const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
candidates.push(skillRoot);

const target = candidates
  .map((root) => path.join(root, 'scripts', 'optimize-images.mjs'))
  .find((p) => fs.existsSync(p));

if (!target) {
  console.error('optimize-images: could not find the project script scripts/optimize-images.mjs. Run from the project root.');
  process.exit(1);
}

const res = spawnSync(process.execPath, [target, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(res.status ?? 1);

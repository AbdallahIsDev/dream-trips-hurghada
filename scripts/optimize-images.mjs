#!/usr/bin/env node
/**
 * optimize-images.mjs — the one image pipeline for this site.
 *
 * Reads scripts/images.config.json, and for every target folder encodes each source image
 * to AVIF + WebP at an exact pixel size, raising quality until the result clears an SSIM
 * floor against the resized original, then trying one step lower and keeping it only if it
 * still clears the floor. Idempotent: a file whose outputs already exist and are newer than
 * the source is skipped, so re-running costs nothing. Pass --force to re-encode regardless.
 *
 *   node scripts/optimize-images.mjs
 *   node scripts/optimize-images.mjs --force
 *   node scripts/optimize-images.mjs --only=trips
 *
 * Add a folder by appending a target to the config; nothing else needs to change.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ssim } from 'ssim.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const SOURCE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff', '.avif']);
const FORMATS = ['webp', 'avif'];

/* ------------------------------------------------------------------ *
 * Ad-hoc mode (skill: optimize-images): when file paths or adhoc flags
 * are given, process exactly those files — rename to kebab-case, keep
 * the original in source-images/, emit a responsive WebP+AVIF set
 * (<base>-<width>.<ext>, widths <= source width, AVIF 4:2:0) with
 * metadata stripped. With no path args the config pipeline below runs
 * unchanged (npm run images).
 * ------------------------------------------------------------------ */

async function runAdhoc(argv) {
  const optVal = (name) => {
    const eq = argv.find((a) => a.startsWith(name + '='));
    if (eq) return eq.slice(name.length + 1);
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : null;
  };
  const legacyQuality = optVal('--quality');
  const qualityWebp = Number(optVal('--quality-webp') ?? legacyQuality ?? 90);
  const qualityAvif = Number(optVal('--quality-avif') ?? legacyQuality ?? 65);
  const widthsOpt = optVal('--widths') || '640,960,1280,1600,1920,2560';
  const maxWidthOpt = optVal('--max-width');
  const maxWidth = maxWidthOpt ? Number(maxWidthOpt) : null;
  const noWebp = argv.includes('--no-webp');
  const noAvif = argv.includes('--no-avif');
  const valueFlags = new Set(['--quality', '--quality-webp', '--quality-avif', '--widths', '--max-width', '--out']);
  const paths = argv.filter((a, i) => !a.startsWith('-') && !valueFlags.has(argv[i - 1]));
  if (!paths.length) {
    console.error('usage: node scripts/optimize-images.mjs [--widths 640,960,1280,1600,1920,2560] [--quality-webp 90] [--quality-avif 65] [--quality <n>] [--max-width <n>] [--out <dir>] [--no-avif|--no-webp] <image-or-folder>...');
    process.exitCode = 1;
    return;
  }

  const PROCESS = new Set(['.jpg', '.jpeg', '.png', '.tif', '.tiff']);
  const SKIP = new Set(['.svg', '.gif', '.webp', '.avif']);
  const root = ROOT;
  let outDir = optVal('--out');
  if (!outDir) {
    // prefer the committed source assets folder (this project syncs
    // assets/ -> public/assets/ on build and prunes public/ extras)
    const rootAssets = path.join(root, 'assets', 'images');
    const pub = path.join(root, 'public', 'assets', 'images');
    const srcAssets = path.join(root, 'src', 'assets', 'images');
    outDir = (await fs.stat(rootAssets).catch(() => null)) ? rootAssets : (await fs.stat(pub).catch(() => null)) ? pub : (await fs.stat(srcAssets).catch(() => null)) ? srcAssets : rootAssets;
  }
  if (!path.isAbsolute(outDir)) outDir = path.resolve(root, outDir);
  const sourceDir = path.join(root, 'source-images');
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir(sourceDir, { recursive: true });

  const hashFile = async (p) => crypto.createHash('sha256').update(await fs.readFile(p)).digest('hex');
  const exists = async (p) => !!(await fs.stat(p).catch(() => null));
  const slugify = (stem) => {
    let s = stem.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const parts = s.split('-').filter(Boolean);
    if (parts.length > 1 && /^[a-f0-9]{6,}$/.test(parts[parts.length - 1])) parts.pop(); // trailing random id hash
    return parts.join('-') || 'image';
  };
  const fmtSize = (n) => (n >= 1024 * 1024 ? (n / 1048576).toFixed(2) + ' MB' : Math.round(n / 1024) + ' KB');
  const publicUrl = (file) => {
    const relPub = path.relative(path.join(root, 'public'), file).split(path.sep).join('/');
    if (!relPub.startsWith('..')) return '/' + relPub;
    // Build syncs assets/ -> public/assets/, so a file under the project
    // root assets folder is served at /<root-relative path>.
    const relRoot = path.relative(root, file).split(path.sep).join('/');
    return relRoot.startsWith('..') ? '/' + path.basename(file) : '/' + relRoot;
  };

  async function collect(inputs) {
    const out = [];
    for (const input of inputs) {
      const st = await fs.stat(input).catch(() => null);
      if (!st) { console.log(`  ! missing, skipped: ${input}`); continue; }
      if (st.isDirectory()) {
        const names = (await fs.readdir(input)).sort();
        for (const n of names) out.push(...(await collect([path.join(input, n)])));
      } else out.push(input);
    }
    return out;
  }

  const files = (await collect(paths)).filter((f) => {
    const ext = path.extname(f).toLowerCase();
    if (SKIP.has(ext)) { console.log(`  = skipped (already optimized/vector): ${path.basename(f)}`); return false; }
    if (!PROCESS.has(ext)) { console.log(`  = skipped (unsupported): ${path.basename(f)}`); return false; }
    return true;
  });

  const rows = [];
  let failures = 0;
  for (const [idx, input] of files.entries()) {
    const ext = path.extname(input).toLowerCase();
    const base0 = slugify(path.basename(input, path.extname(input)));
    const inHash = await hashFile(input);
    const inMeta = await sharp(input).metadata();
    const inSize = (await fs.stat(input)).size;

    // source copy name: reuse when identical content is already kept, else suffix — never overwrite
    let base = base0;
    for (let n = 2; ; n++) {
      const dest = path.join(sourceDir, base + ext);
      if (!(await exists(dest))) break;
      if ((await hashFile(dest)) === inHash) break;
      base = `${base0}-${n}`;
    }
    const sourceCopy = path.join(sourceDir, base + ext);
    if (path.resolve(input) === path.resolve(sourceCopy)) {
      console.log(`  source kept (input already in source-images/, reusing itself): ${path.relative(root, sourceCopy)}`);
    } else if (!(await exists(sourceCopy))) {
      await fs.copyFile(input, sourceCopy);
      console.log(`  source kept: ${path.relative(root, sourceCopy)}`);
    } else {
      console.log(`  source kept (already present, identical): ${path.relative(root, sourceCopy)}`);
    }

    // Responsive widths: never upscale; optional --max-width cap. sRGB
    // conversion first, then lanczos3 resize; metadata stripped (no
    // withMetadata), no sharpening. AVIF default chromaSubsampling 4:2:0.
    let widths = [...new Set(widthsOpt.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
    widths = widths.filter((w) => w <= inMeta.width && (maxWidth === null || w <= maxWidth));
    if (!widths.length) widths = [maxWidth !== null && maxWidth < inMeta.width ? maxWidth : inMeta.width];
    const make = (width) => sharp(input).toColourspace('srgb').resize({ width, kernel: 'lanczos3' });
    const row = { name: base, w: inMeta.width, h: inMeta.height, inSize, outputs: [] };

    async function encodeNeverLarger(fmt, width, startQuality) {
      let q = startQuality;
      for (;;) {
        const buf = fmt === 'webp'
          ? await make(width).webp({ quality: q, effort: 6 }).toBuffer()
          : await make(width).avif({ quality: q, effort: 6, chromaSubsampling: '4:2:0' }).toBuffer();
        if (buf.length < inSize) return { buf, quality: q };
        if (q <= 10) {
          console.warn(`  ! WARNING: ${base}-${width}.${fmt} q${q} (${fmtSize(buf.length)}) is still >= original (${fmtSize(inSize)}); writing anyway at floor quality`);
          return { buf, quality: q };
        }
        const next = Math.max(10, q - 10);
        console.warn(`  ! WARNING: ${base}-${width}.${fmt} q${q} (${fmtSize(buf.length)}) >= original (${fmtSize(inSize)}) — retrying at q${next}`);
        q = next;
      }
    }

    for (const width of widths) {
      const height = Math.round((width * inMeta.height) / inMeta.width);
      const entry = { width, height, webp: null, avif: null };
      for (const fmt of ['webp', 'avif']) {
        if (fmt === 'webp' && noWebp) continue;
        if (fmt === 'avif' && noAvif) continue;
        const startQ = fmt === 'webp' ? qualityWebp : qualityAvif;
        const { buf, quality: usedQ } = await encodeNeverLarger(fmt, width, startQ);
        const out = path.join(outDir, `${base}-${width}.${fmt}`);
        await fs.writeFile(out, buf);
        entry[fmt] = { size: buf.length, quality: usedQ, path: out, url: publicUrl(out) };
        const m = await sharp(out).metadata();
        const clean = !m.exif && !m.icc && !m.xmp && !m.iptc;
        const dimsOk = m.width === width && m.height === height;
        if (!clean || !dimsOk) failures++;
        console.log(`  verify ${base}-${width}.${fmt}: ${m.width}x${m.height} dimsOk=${dimsOk} metadataStripped=${clean} q${usedQ}`);
      }
      row.outputs.push(entry);
    }
    rows.push(row);

    // Per-width size table (original-resized reference: n/a — saved% is vs the source file).
    console.log(`\n${base} — per-width sizes (source ${inMeta.width}x${inMeta.height}, ${fmtSize(inSize)})`);
    console.log(`${'width'.padEnd(8)}${'reference'.padStart(11)}${'webp'.padStart(14)}${'avif'.padStart(14)}${'saved'.padStart(9)}`);
    for (const o of row.outputs) {
      const best = Math.min(o.webp?.size ?? Infinity, o.avif?.size ?? Infinity);
      const saved = isFinite(best) ? (1 - best / inSize) * 100 : 0;
      const wCell = o.webp ? `${fmtSize(o.webp.size)} q${o.webp.quality}` : '-';
      const aCell = o.avif ? `${fmtSize(o.avif.size)} q${o.avif.quality}` : '-';
      console.log(`${String(o.width).padEnd(8)}${'n/a'.padStart(11)}${wCell.padStart(14)}${aCell.padStart(14)}${saved.toFixed(1).padStart(8)}%`);
    }

    const eager = idx === 0;
    const srcsetFor = (fmt) => row.outputs.filter((o) => o[fmt]).map((o) => `${o[fmt].url} ${o.width}w`).join(', ');
    const fallbackEntry = [...row.outputs].reverse().find((o) => o.width <= 1920 && (o.webp || o.avif)) || row.outputs[row.outputs.length - 1];
    const fallbackFmt = fallbackEntry.webp ? 'webp' : 'avif';
    const fallbackUrl = fallbackEntry[fallbackFmt].url;
    console.log(`\n<picture>`);
    if (!noAvif) console.log(`  <source srcset="${srcsetFor('avif')}" sizes="100vw" type="image/avif" />`);
    if (!noWebp) console.log(`  <source srcset="${srcsetFor('webp')}" sizes="100vw" type="image/webp" />`);
    console.log(`  <img src="${fallbackUrl}" width="${inMeta.width}" height="${inMeta.height}" alt="TODO: describe this image"${eager ? ' fetchpriority="high" loading="eager"' : ' loading="lazy"'} decoding="async" />`);
    console.log(`</picture>`);
    if (eager) {
      const preloadFmt = !noAvif ? 'avif' : 'webp';
      console.log(`<link rel="preload" as="image" imagesrcset="${srcsetFor(preloadFmt)}" imagesizes="100vw" fetchpriority="high" />\n`);
    } else {
      console.log(``);
    }
  }

  console.log('-'.repeat(78));
  console.log(`${'file'.padEnd(38)}${'original'.padStart(11)}${'widths'.padStart(20)}${'saved'.padStart(9)}`);
  console.log('-'.repeat(78));
  for (const r of rows) {
    const sizes = r.outputs.flatMap((o) => [o.webp?.size, o.avif?.size]).filter((n) => n != null);
    const best = sizes.length ? Math.min(...sizes) : Infinity;
    const saved = isFinite(best) ? (1 - best / r.inSize) * 100 : 0;
    console.log(
      `${r.name.padEnd(38)}${fmtSize(r.inSize).padStart(11)}${r.outputs.map((o) => o.width).join(',').padStart(20)}${saved.toFixed(1).padStart(8)}%`
    );
    console.log(`  ${r.w}x${r.h}  avif chromaSubsampling: 4:2:0`);
  }
  console.log('-'.repeat(78));
  if (failures) process.exitCode = 1;
}

const adhocArgs = process.argv.slice(2);
const isAdhoc = adhocArgs.some(
  (a) =>
    !a.startsWith('-') ||
    a === '--quality' || a.startsWith('--quality=') ||
    a === '--quality-webp' || a.startsWith('--quality-webp=') ||
    a === '--quality-avif' || a.startsWith('--quality-avif=') ||
    a === '--widths' || a.startsWith('--widths=') ||
    a === '--max-width' || a.startsWith('--max-width=') ||
    a === '--out' || a.startsWith('--out=') || a === '--no-avif' || a === '--no-webp'
);
if (isAdhoc) {
  await runAdhoc(adhocArgs);
  process.exit(process.exitCode || 0);
}

/* ------------------------------------------------------------------ args */

const argv = process.argv.slice(2);
const FORCE = argv.includes('--force');
const ONLY = (argv.find((a) => a.startsWith('--only=')) || '').split('=')[1] || null;

/* ------------------------------------------------------------------ util */

const kb = (n) => (n >= 1024 * 1024 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(0) + ' KB');
const pad = (s, n) => String(s).padEnd(n);
const padl = (s, n) => String(s).padStart(n);

async function statOrNull(p) {
  try {
    return await fs.stat(p);
  } catch {
    return null;
  }
}

/** The reference is the lossless resize, not the original file. Comparing the encoder against
 *  a downscaled reference isolates codec loss from resampling loss, which is the only thing
 *  the quality setting actually controls. */
async function resizeRaw(input, t) {
  return sharp(input)
    .resize({ width: t.width, height: t.height, fit: t.fit, position: t.position, kernel: t.kernel })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

const asClamped = (buf) => new Uint8ClampedArray(buf.buffer, buf.byteOffset, buf.length);

async function measureBuf(encoded, ref) {
  const { data, info } = await sharp(encoded).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== ref.info.width || info.height !== ref.info.height) {
    throw new Error(`decoded size ${info.width}x${info.height} != ${ref.info.width}x${ref.info.height}`);
  }
  const { mssim } = ssim(
    { data: asClamped(ref.data), width: info.width, height: info.height },
    { data: asClamped(data), width: info.width, height: info.height },
    { downsample: 'fast' }
  );
  return mssim;
}

/** Encodes to a buffer. The encoder method is called by name — toFile() infers the format from
 *  the extension and silently ignores an options object, so the settings must be applied here.
 *  No withMetadata() anywhere: sharp strips EXIF/ICC/XMP by default, which is what we want. */
async function encodeBuffer(input, t, fmt, quality) {
  let p = sharp(input)
    .resize({ width: t.width, height: t.height, fit: t.fit, position: t.position, kernel: t.kernel })
    .toColourspace('srgb');

  const o = t.formats[fmt];
  if (fmt === 'webp') {
    p = p.webp({ quality, effort: o.effort, smartSubsample: o.smartSubsample });
  } else {
    p = p.avif({ quality, effort: o.effort, chromaSubsampling: o.chromaSubsampling });
  }
  return p.toBuffer();
}

/**
 * Quality search, all in memory so no temp files are written. Start at the configured quality;
 * if it clears the floor, try one step lower and keep it only when it still clears. If it fails,
 * step up until it passes. The winner is written once.
 *
 * A target may pin the quality per file and format (`pin: { stem: { webp: 83, avif: 60 } }`) for
 * the cases where one step either side of the default is a bad trade — a single-step search can
 * only find the neighbours of the starting quality, not the point where the curve actually
 * crosses the floor. A pin still gets measured, and still reports if it lands below the floor.
 */
async function encodeWithFloor(input, outPath, t, fmt, ref, pin) {
  const floor = t.ssimFloor;
  const step = t.qualityStep;

  const run = async (q) => {
    const buf = await encodeBuffer(input, t, fmt, q);
    return { q, buf, size: buf.length, score: await measureBuf(buf, ref) };
  };

  if (typeof pin === 'number') {
    const pinned = await run(pin);
    await fs.writeFile(outPath, pinned.buf);
    return {
      quality: pinned.q,
      size: pinned.size,
      score: pinned.score,
      raised: false,
      lowered: false,
      pinned: true,
      tries: [{ q: pinned.q, size: pinned.size, score: pinned.score }],
    };
  }

  let best = await run(t.formats[fmt].quality);
  const tries = [best];
  let raised = false;
  let lowered = false;

  if (best.score < floor) {
    raised = true;
    while (best.score < floor && best.q < t.maxQuality) {
      best = await run(Math.min(best.q + step, t.maxQuality));
      tries.push(best);
    }
  } else if (best.q - step > 0) {
    const cand = await run(best.q - step);
    tries.push(cand);
    if (cand.score >= floor) {
      best = cand;
      lowered = true;
    }
  }

  await fs.writeFile(outPath, best.buf);
  return {
    quality: best.q,
    size: best.size,
    score: best.score,
    raised,
    lowered,
    tries: tries.map(({ q, size, score }) => ({ q, size, score })),
  };
}

/* ------------------------------------------------------------------ main */

const configPath = path.join(HERE, 'images.config.json');
const raw = JSON.parse(await fs.readFile(configPath, 'utf8'));
const defaults = raw.defaults;

const targets = raw.targets
  .filter((t) => !ONLY || t.name === ONLY)
  .map((t) => ({
    fit: defaults.fit,
    position: defaults.position,
    kernel: defaults.kernel,
    ssimFloor: defaults.ssimFloor,
    qualityStep: defaults.qualityStep,
    maxQuality: defaults.maxQuality,
    formats: defaults.formats,
    ...t,
  }));

if (!targets.length) {
  console.error(ONLY ? `no target named "${ONLY}" in images.config.json` : 'no targets configured');
  process.exit(1);
}

const rows = [];
let encodedCount = 0;
let skippedCount = 0;
let inBytes = 0;
let outBytes = 0;
let failures = 0;

for (const t of targets) {
  const inDir = path.join(ROOT, t.input);
  const outDir = path.join(ROOT, t.output);

  const entries = (await fs.readdir(inDir)).filter((f) => SOURCE_EXT.has(path.extname(f).toLowerCase())).sort();

  if (!entries.length) {
    console.error(`  ! ${t.name}: no source images in ${t.input}`);
    continue;
  }

  await fs.mkdir(outDir, { recursive: true });
  /* A target may give only a width (fit: 'inside'); the height then follows the source ratio and
     nothing is cropped. Print it that way instead of "940xundefined". */
  const sizeLabel = t.height ? `${t.width}x${t.height}` : `${t.width} wide (height follows the source ratio)`;
  console.log(`\n${t.name}  ${sizeLabel}  ${entries.length} source image(s)  ${t.input} -> ${t.output}`);

  for (const file of entries) {
    const input = path.join(inDir, file);
    const stem = path.basename(file, path.extname(file));
    const name = (t.rename && t.rename[stem]) || stem;
    const inStat = await fs.stat(input);
    inBytes += inStat.size;

    const outs = FORMATS.map((fmt) => path.join(outDir, `${name}.${fmt}`));
    const outStats = await Promise.all(outs.map(statOrNull));
    const fresh =
      !FORCE && outStats.every((s) => s && s.mtimeMs >= inStat.mtimeMs) && outStats.every((s) => s.size > 0);

    if (fresh) {
      skippedCount++;
      const sizes = outStats.map((s) => s.size);
      outBytes += sizes.reduce((a, b) => a + b, 0);
      rows.push({
        name,
        inBytes: inStat.size,
        out: Object.fromEntries(FORMATS.map((f, i) => [f, { size: sizes[i], quality: '-', score: null, cached: true }])),
        cached: true,
      });
      console.log(`  = ${pad(name, 22)} up to date, skipped`);
      continue;
    }

    const ref = await resizeRaw(input, t);
    const out = {};

    for (const [i, fmt] of FORMATS.entries()) {
      const pin = t.pin && t.pin[stem] && t.pin[stem][fmt];
      const res = await encodeWithFloor(input, outs[i], t, fmt, ref, pin);
      out[fmt] = { size: res.size, quality: res.quality, score: res.score, tries: res.tries, raised: res.raised, lowered: res.lowered, pinned: res.pinned };
      outBytes += res.size;
      if (res.score < t.ssimFloor) failures++;
      const flag = res.score < t.ssimFloor ? 'FAIL' : res.pinned ? 'pinned' : res.raised ? 'raised' : res.lowered ? 'lowered' : '';
      console.log(
        `  + ${pad(name, 22)} ${pad(fmt, 5)} q${padl(res.quality, 3)}  ${padl(kb(res.size), 9)}  ${padl(
          `${ref.info.width}x${ref.info.height}`,
          9
        )}  ssim ${res.score.toFixed(4)}  ${flag}`
      );
    }

    encodedCount++;
    rows.push({ name, inBytes: inStat.size, out });
  }
}

/* ------------------------------------------------------------------ report */

console.log('\n' + '-'.repeat(78));
console.log(`${pad('file', 24)}${padl('source', 11)}${padl('webp', 11)}${padl('avif', 11)}${padl('saved', 9)}`);
console.log('-'.repeat(78));
for (const r of rows) {
  const w = r.out.webp.size;
  const a = r.out.avif.size;
  const best = Math.min(w, a);
  const saved = (1 - best / r.inBytes) * 100;
  console.log(
    `${pad(r.name, 24)}${padl(kb(r.inBytes), 11)}${padl(kb(w) + ' q' + r.out.webp.quality, 11)}${padl(
      kb(a) + ' q' + r.out.avif.quality,
      11
    )}${padl(saved.toFixed(1) + '%', 9)}`
  );
}
console.log('-'.repeat(78));
console.log(
  `${pad('total', 24)}${padl(kb(inBytes), 11)}${padl('', 22)}${padl(((1 - outBytes / inBytes) * 100).toFixed(1) + '%', 9)}`
);
console.log(
  `\n${encodedCount} encoded, ${skippedCount} skipped${failures ? `, ${failures} below the SSIM floor` : ', all above the SSIM floor'}`
);
console.log(`bytes in ${inBytes} -> out ${outBytes}\n`);

if (failures) process.exitCode = 1;

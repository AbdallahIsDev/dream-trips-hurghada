---
name: optimize-images
description: Use when the user gives one or more image paths or a folder to prepare for the website — optimize/compress raster images (JPG, JPEG, PNG, TIFF) into WebP + AVIF for production, with the original preserved.
---

# Optimize Images

Prepare raster images for the website: keep the full-quality original, strip all metadata, and emit a responsive WebP + AVIF set at widths up to the original width (never upscale). Never crop or sharpen; the only pixel changes are the sRGB conversion, the lanczos3 resize, and the codec encode.

## When to use

The user gives one or more image file paths or a folder to prepare for the website. Skip SVG, GIF, and already-optimized WebP/AVIF inputs.

## Steps

1. Inspect the project conventions first: framework, where production assets live (for example `public/assets/images/` in this Astro project), and `.gitignore`. Follow them; do not invent new locations.
2. Run the script from the project root — it does the rename, the source copy, the encodes, and the verification:

   ```bash
   node scripts/optimize-images.mjs --out <project-assets-dir> <paths...>
   # this project: assets/images/travel (source folder, synced to
   # public/assets/ on build — files placed directly in public/ get pruned)
   # or via npm: npm run images:optimize -- --out <dir> <paths...>
   ```

   Flags: `--widths <list>` (comma list, default `640,960,1280,1600,1920,2560`; widths above the source width are dropped, never upscaled), `--quality-webp <n>` (default 90), `--quality-avif <n>` (default 65), `--max-width <n>` (optional cap), `--quality <n>` (legacy override applying to both formats when the specific flags are absent), `--out <dir>`, `--no-avif`, `--no-webp`. Folders are processed recursively.
3. Renaming is automatic: lowercase kebab-case slug of the file name, with a trailing random hex id token dropped (for example `Boats_anchored_near_sandy_island_81fffc34.jpg` → `boats-anchored-near-sandy-island.jpg`). If the content is ambiguous from the file name alone, ask the user what to name it instead of guessing.
4. The original is copied, byte-identical and only renamed, into `source-images/` at the project root (gitignored — never committed). If a file with that name already exists *with different content*, a numeric suffix (`-2`, `-3`, …) is added. **Never overwrite an existing file without telling the user**; identical content is reused as-is (idempotent re-runs).
5. Encoding (sharp): convert to sRGB first, then lanczos3-resize to each width and encode WebP (default quality 90, effort 6) and AVIF (default quality 65, effort 6, `chromaSubsampling: '4:2:0'`). No `withMetadata()` — sharp strips EXIF/XMP/IPTC/ICC/comments by default. No crop/sharpen. Output naming is `<base>-<width>.<ext>` in the out dir. **Never-larger-than-source rule:** if an encoded file is ≥ the original file size, the script warns and retries at quality −10 (repeated, floor q10) until it is smaller.
6. Verify from the script output: each output's dimensions match its target width (height follows the source ratio) and no metadata remains. Then print the per-width size table (width | original-resized reference n/a | WebP KB | AVIF KB | % saved vs the source file), the ready-to-use `<picture>` snippet (`srcset` with AVIF first, then WebP, `sizes="100vw"`, fallback `<img>` at the largest available width ≤1920 with intrinsic `width`/`height` and `alt="TODO: describe this image"`, `fetchpriority="high" loading="eager"` for the first image and `lazy` for the rest), and the matching preload `<link>` line for the first image.
7. **Never change page code or components unless the user asks.**

## Folder conventions

- `source-images/` (project root) — full-quality originals, renamed only. Gitignored, never committed.
- Project assets folder (this project: `assets/images/travel/`, the source folder that syncs to `public/assets/` on build) — optimized responsive `.webp`/`.avif` sets (`<base>-<width>.<ext>`) that get committed and served. Never write optimized files directly into a synced/generated folder like `public/assets/` — the sync prunes them. Follow whatever the project already does.

## Project note

`scripts/optimize-images.mjs` has two modes: with file paths or adhoc flags it runs this skill's per-file pipeline; with no path arguments it runs the existing config-driven pipeline (`scripts/images.config.json`, `npm run images`). The skill copy at `scripts/optimize-images.mjs` inside this skill folder is a thin wrapper that finds and runs the project script.

## Example

```bash
node scripts/optimize-images.mjs --out assets/images/travel "C:/Users/me/Downloads/Boats_anchored_near_sandy_island_81fffc34.jpg"
```

Produces `source-images/boats-anchored-near-sandy-island.jpg` and the responsive set `assets/images/travel/boats-anchored-near-sandy-island-{640,960,1280,1600,1920,2560}.{webp,avif}` (widths ≤ source width only), a printed per-width size table, a `<picture>` snippet, and a preload `<link>` line. Example with the hero AVIF quality chosen from a 1920w matrix test: `node scripts/optimize-images.mjs --out assets/images/travel --quality-avif 60 "source-images/boats-anchored-near-sandy-island.jpg"`.

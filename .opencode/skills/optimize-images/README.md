# optimize-images skill

Prepare website images: preserve the original, emit optimized WebP + AVIF.

## Usage

From the project root:

```bash
node scripts/optimize-images.mjs --out <assets-dir> <image-or-folder> [more paths...]
npm run images:optimize -- --out <assets-dir> <paths...>
node .opencode/skills/optimize-images/scripts/optimize-images.mjs --out <assets-dir> <paths...>  # via the skill wrapper
```

Flags: `--widths <list>` (comma list, default `640,960,1280,1600,1920,2560`; never upscales — widths above the source width are dropped), `--quality-webp <n>` (default 90), `--quality-avif <n>` (default 65), `--max-width <n>` (optional cap), `--quality <n>` (legacy override for both formats when the specific flags are absent), `--out <dir>`, `--no-avif`, `--no-webp`.
Inputs may be files or folders (recursive). JPG/JPEG/PNG/TIFF are processed;
SVG, GIF, WebP and AVIF inputs are skipped and reported.

## Folder conventions

- `source-images/` at the project root holds the **originals**: full-quality
  files, renamed to lowercase kebab-case and otherwise untouched. The folder
  is listed in `.gitignore`, so originals are never committed.
- The project **assets folder** holds the optimized production files
  (responsive `.webp` + `.avif` sets named `<base>-<width>.<ext>`,
  metadata stripped). In this Astro project that is `assets/images/travel/` (the
  source folder; `scripts/sync-assets.mjs` copies it to `public/assets/`
  on build and prunes anything placed in `public/` directly — pass the
  source folder with `--out`). These are the files that get
  committed/served.

## What the script guarantees

- Metadata stripped (EXIF/XMP/IPTC/ICC/comments), sRGB conversion first so
  colors do not shift when the ICC profile is removed, then lanczos3 resize.
- Responsive widths (default 640–2560, ≤ source width, never upscale); no
  cropping/sharpening.
- WebP effort 6 (default quality 90); AVIF effort 6 (default quality 65),
  `chromaSubsampling: '4:2:0'`.
- Never-larger-than-source: an encoded file ≥ the original size is retried
  at quality −10 (floor q10) with a printed warning until it is smaller.
- Never overwrites a different file: name collisions get a numeric suffix;
  identical sources are reused (idempotent). An input already inside
  `source-images/` reuses itself.
- Prints a per-width size table, a ready-to-use `<picture>` snippet
  (`sizes="100vw"`), and a preload `<link>` line for the first image.
- Example for this project: `node scripts/optimize-images.mjs --out assets/images/travel <paths...>`
- Never edits page code.

# Dream Trips Hurghada

A static travel website for a Hurghada trip operator. Islands, diving, desert safari, Luxor, Cairo, boats, wellness and the city tour, each with its price.

The project keeps two static frontends:

- the Astro site in `src/` (the main site)
- the legacy single-file landing page `index.html`, built with `build-static.js`

There is no backend, database, bot or serverless function.

## Content

- `clients/dream-trips.json` - business details, pages, the 20 trips and prices, places, guest notes, FAQ, legal links.
- `content/travel.json` - travel copy defaults and privacy/terms sections.
- `assets/images/travel/` - travel photographs (credits in `CREDITS.md`).
- Contact details are placeholders: `hello@dreamtripshurghada.example` and a reserved 555 phone number.

## Forms and modal

The estimate modal and the contact form keep their full UI: validation, step navigation, sending state and the success panel. Delivery is local (`src/lib/estimateDeliver.ts` and the stub in `index.html`), so submitting shows the success state but sends nothing.

## Commands

```sh
npm install
npm run build          # Astro -> dist/
npm run build:legacy   # index.html -> dist-legacy/index.html
npm run serve          # static server on http://127.0.0.1:8791
```

`npm run build` runs `sync-assets` first and copies `assets/` into `public/assets/`.

## Structure

- `src/` - Astro pages, components, styles, the estimate modal and the contact form.
- `index.html` + `build-static.js` - legacy landing page and static builder.
- `lib/` - the build-time modules the legacy builder needs.
- `scripts/` - static tooling (serve, assets sync, image/icon/OG helpers).
- `docs/` - design system notes.
- `dist/` and `dist-legacy/` - built static output.

## Deploy

`dist/` and `dist-legacy/` are plain static output. Host either on any static host (including Vercel as a static site). No functions, cron jobs or environment variables are needed.

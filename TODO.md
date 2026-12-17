# TODO — replace before launch

- [ ] **TODO_CONFIRM_WITH_CLIENT** (see `src/config.ts`): confirm (1) typical
      WhatsApp reply time, (2) whether guests pay anything before
      confirmation, (3) guide/captain languages, (4) who captains each boat.
      Current copy promises none of these.

- [x] **WhatsApp number:** set in `src/config.ts` (`201039472188`). Every
      wa.me link follows automatically. Still to do: send a real test message
      from a phone to confirm delivery.
- [ ] **submitLead:** implement the Advanced-package delivery in
      `src/lib/estimateDeliver.ts` (`submitLead(data)`) — API call sending the
      lead to Telegram/email. The WhatsApp summary link already works.
- [ ] **Testimonials:** replace the 5 sample guest notes with real reviews
      (first names only unless permission given), then set
      `SHOW_PLACEHOLDER_TAG = false` in `src/config.ts` (or remove the tag).
- [ ] **Final copy:** native German review of `src/i18n.ts` (Sie form) and
      final English copy in `clients/dream-trips.json` / `content/travel.json`.
- [ ] **Final images:** confirm each trip photo matches the activity (some
      Unsplash photos are generic); swap in operator's own photos if desired
      and update `IMAGE_SOURCES.md` + `assets/images/travel/CREDITS.md`.
- [ ] **Contact details:** replace placeholders
      (`hello@dreamtripshurghada.example`, reserved 555 phone) in
      `clients/dream-trips.json` (biz + footerContact list).
- [ ] **Prices/details:** confirm all 20 prices, durations and inclusions
      with the operator (cards + service pages read from the same data).
- [ ] **Modal questions (optional):** replace the "travel window" options
      with a real date field if the client wants exact dates.
- [ ] **Subpage i18n leftovers:** service-detail "included/process/price"
      lists and the routes/places pages are still English-only in DE mode;
      translate via `src/i18n.ts` if the client wants full DE subpages.
- [ ] **Deploy:** pick one static output (`dist/` Astro recommended) and host
      it; no env vars or server functions needed. Decide whether to drop the
      legacy `dist-legacy/` build.

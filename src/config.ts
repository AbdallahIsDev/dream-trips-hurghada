/*
 * Site configuration — single source for demo placeholders.
 * WHATSAPP_NUMBER is THE one place the number lives (international format,
 * no "+"). Replace "REPLACE_ME" with the real number before launch; every
 * WhatsApp link on the site is built from it via waLink().
 */
export const WHATSAPP_NUMBER = "201039472188";

/*
 * Site URL + indexability — two env flags, three build modes:
 *  - demo: neither set. https://dreamtripshurghada.example, noindex,nofollow,
 *    robots.txt Disallow, no sitemap.
 *  - preview/portfolio: PUBLIC_SITE_URL only (e.g.
 *    https://www.dreamtripshurghada.com). Canonical / Open Graph / JSON-LD /
 *    e-mail domain use the real host (good link previews), but still
 *    noindex,nofollow, robots.txt Disallow, and no sitemap.
 *  - production: PUBLIC_SITE_URL + PUBLIC_INDEXABLE=true. index,follow,
 *    robots.txt Allow + Sitemap line, sitemap generated.
 * PUBLIC_SITE_URL is the base URL (no trailing slash kept); anything other
 * than PUBLIC_INDEXABLE="true" counts as not indexable.
 */
const envSiteUrl = String(import.meta.env.PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
export const SITE_URL = envSiteUrl || "https://dreamtripshurghada.example";
/** True when PUBLIC_SITE_URL was actually set in the build env. */
export const HAS_SITE_URL = !!envSiteUrl;
export const INDEXABLE = String(import.meta.env.PUBLIC_INDEXABLE || "").trim() === "true";
export const IS_LIVE_SITE = INDEXABLE && HAS_SITE_URL;

/** Absolute page URL on SITE_URL with exactly one trailing slash (root → SITE_URL + "/"). */
export function pageUrl(path = "/"): string {
  const clean = String(path || "").replace(/^\/+/, "").replace(/\/+$/, "");
  return clean ? `${SITE_URL}/${clean}/` : `${SITE_URL}/`;
}

/*
 * Homepage hero photo set — the ONE source for both the BaseLayout preload
 * and the Hero <picture>. Source is source-images/morning-boat-on-turquoise-
 * waters.png (1671×941, so no 1920w/2560w exists — never upscale); widths
 * are the responsive AVIF/WebP files present in assets/images/travel/.
 */
export const HERO_IMAGE = { base: "/assets/images/travel/morning-boat-on-turquoise-waters", widths: [640, 960, 1280, 1600, 1920, 2560] } as const;

/** Show the "Sample reviews (placeholder)" tag in the guest-notes section. */
export const SHOW_PLACEHOLDER_TAG = false;

/*
 * Claims that must be confirmed with the client before any copy may promise
 * them. The site copy stays neutral until each item is confirmed:
 *  - typical WhatsApp reply time (no "we reply within X" claim yet)
 *  - whether guests pay anything before their trip is confirmed
 *  - which languages the guides/captains speak
 *  - who captains each boat (named captain, crew size)
 */
/** Section photo on the homepage "How it works" block (real Red Sea boat photo still to come). */
export const SHOW_SECTION_PHOTO = false;

export const TODO_CONFIRM_WITH_CLIENT = {
  replyTime: "Confirm typical WhatsApp reply time before publishing any reply-time promise.",
  paymentTerms: "Confirm whether guests pay anything before confirmation; do not promise 'pay nothing upfront' until confirmed.",
  guideLanguages: "Confirm which languages guides and captains speak.",
  captain: "Confirm who captains each boat; do not name captains or crew sizes until confirmed.",
} as const;

/* Optional reply-time line under the reassurance items. Empty = hidden.
   TODO_CONFIRM_WITH_CLIENT: fill only with a reply-time promise the client confirms. */
export const REPLY_TIME_TEXT = "";

/** https://wa.me/<number>?text=<url-encoded message> */
export function waLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

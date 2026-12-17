import { SITE_URL, IS_LIVE_SITE } from "../config";

export const prerender = true;

export function GET() {
  const body = IS_LIVE_SITE
    ? `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap-index.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

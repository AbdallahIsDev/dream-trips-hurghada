// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import { loadEnv } from "vite";

// Same env logic as src/config.ts (this file runs in Node, no import.meta.env):
// demo = neither set; preview = PUBLIC_SITE_URL only; production = both set.
// loadEnv reads a project-root .env file (PUBLIC_-prefixed vars only); real
// process.env vars are spread last so they win over the .env file.
const env = { ...loadEnv(process.env.NODE_ENV || "development", process.cwd(), "PUBLIC_"), ...process.env };
const envSiteUrl = String(env.PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
const siteUrl = envSiteUrl || "https://dreamtripshurghada.example";
const live = String(env.PUBLIC_INDEXABLE || "").trim() === "true" && !!envSiteUrl;

// https://astro.new/config
export default defineConfig({
  site: siteUrl,
  trailingSlash: "always",
  integrations: [react(), ...(live ? [sitemap()] : [])],
  // no Astro dev toolbar panel in the browser during local/TUNNEL preview
  devToolbar: {
    enabled: false,
  },
  // dev only: allow the tunnel/LAN hostnames (Vite blocks unknown Host headers otherwise)
  server: {
    allowedHosts: true,
  },
  vite: {
    plugins: [tailwindcss()],
  },
});

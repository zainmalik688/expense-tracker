// Vite + Vitest configuration, plus the installable PWA (manifest + service worker).
import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import vercel from "./vercel.json" with { type: "json" };

// `npm run preview` sends the same security headers as Vercel, so a CSP problem shows
// up before deploying. "upgrade-insecure-requests" is left out locally because the
// preview runs on plain http.
const previewHeaders = Object.fromEntries(
  vercel.headers
    .find((rule) => rule.source === "/(.*)")
    .headers.map(({ key, value }) => [key, value.replace(/;\s*upgrade-insecure-requests/, "")]),
);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate", // a new version installs itself on the next visit
      injectRegister: "script", // a separate file, never an inline script (CSP)
      includeAssets: ["favicon.ico", "icon.svg", "apple-touch-icon-180x180.png", "robots.txt"],
      manifest: {
        name: "Expense Tracker",
        short_name: "Expenses",
        description: "Private, offline expense tracker.",
        lang: "en",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#f4d9c6",
        theme_color: "#f4d9c6",
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Only the app's own files are cached. There is no runtime caching at all,
        // so /api/* (the chat) is never cached and always goes to the network.
        globPatterns: ["**/*.{js,css,html,svg,png,ico,txt}"],
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    sourcemap: false, // no source maps on the public site
  },
  preview: {
    headers: previewHeaders,
  },
  test: {
    environment: "node",
    // tests/api (Phase e) is still a placeholder with no tests, which Vitest treats
    // as a failure. Add it here when it is written.
    include: ["tests/core/**/*.test.js", "tests/storage/**/*.test.js", "tests/api/**/*.test.js"],
  },
});

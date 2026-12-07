// Vite + Vitest configuration.
// Phase (d) adds vite-plugin-pwa (with injectRegister: "script", never "inline").
import { defineConfig } from "vitest/config";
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
  plugins: [react(), tailwindcss()],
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
    include: ["tests/core/**/*.test.js", "tests/storage/**/*.test.js"],
  },
});

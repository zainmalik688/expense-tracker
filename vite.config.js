// Vite + Vitest configuration.
// Phase (a): tests only. Phase (b) adds the React and Tailwind plugins,
// Phase (d) adds vite-plugin-pwa (with injectRegister: "script", never "inline").
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // tests/storage (Phase b) and tests/api (Phase e) are still placeholders with no
    // tests, which Vitest treats as failures. Add them here when they are written.
    include: ["tests/core/**/*.test.js"],
  },
});

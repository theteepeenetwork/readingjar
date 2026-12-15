import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Readingjar is served at storyjar.co.uk/readingjar, so every asset and route
// lives under this base path. Change it in one place: here.
export const BASE = "/readingjar/";

export default defineConfig({
  base: BASE,
  plugins: [react()],
  server: { port: 5184, strictPort: false },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});

import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    passWithNoTests: true,
    setupFiles: ["./vitest.setup.ts"],
    exclude: ["e2e/**", "node_modules/**"],
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text-summary"],
      // Floors that only ever rise.
      thresholds: { statements: 59, branches: 48, functions: 54, lines: 60 },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "server-only": path.resolve(__dirname, "./src/test/empty-module.ts"),
    },
  },
});

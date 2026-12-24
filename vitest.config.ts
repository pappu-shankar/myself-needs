import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    passWithNoTests: true,
    setupFiles: ["./vitest.setup.ts"],
    exclude: ["e2e/**", "node_modules/**", ".claude/**"],
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text-summary"],
      // Floors that only ever rise.
      thresholds: { statements: 63, branches: 54, functions: 58, lines: 64 },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "server-only": path.resolve(__dirname, "./src/test/empty-module.ts"),
    },
  },
});

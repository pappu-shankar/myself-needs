// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import betterTailwindcss from "eslint-plugin-better-tailwindcss";
import vitest from "@vitest/eslint-plugin";
import playwright from "eslint-plugin-playwright";
import { designSystemRestrictions, rawControlRestrictions } from "./eslint.design-system.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // This repo's one-off verification server build dir (AGENTS.md) — same
    // reason as .next/** above, just a different distDir.
    ".next-verify/**",
    ".next-verify-*/**",
    // Agent worktrees and local tooling state: full copies of the repo, not
    // this checkout's source.
    ".claude/**",
    // Vendored, gitignored MediaPipe WASM/model assets for the fashion
    // module (scripts/fetch-fashion-models.sh) — generated third-party
    // binaries/bundles, not source we own or want linted.
    "public/models/**",
    "coverage/**",
    "playwright-report/**",
    "storybook-static/**",
  ]),
  ...storybook.configs["flat/recommended"],

  // eslint-config-next already registers the plugin, so only its rules are added.
  { files: ["**/*.{ts,tsx}"], rules: jsxA11y.flatConfigs.recommended.rules },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  { files: ["scripts/**", "e2e/**"], rules: { "no-console": "off" } },

  // The design system: docs/design/.
  {
    files: ["src/**/*.tsx", "src/**/*.ts"],
    plugins: { "better-tailwindcss": betterTailwindcss },
    settings: { "better-tailwindcss": { entryPoint: "src/app/globals.css" } },
    rules: {
      "better-tailwindcss/no-restricted-classes": ["error", { restrict: designSystemRestrictions }],
      // F-39: catch class lists that repeat, contradict or use a long form.
      "better-tailwindcss/no-duplicate-classes": "error",
      "better-tailwindcss/no-conflicting-classes": "error",
      "better-tailwindcss/no-deprecated-classes": "error",
      "better-tailwindcss/enforce-canonical-classes": "error",
      "better-tailwindcss/enforce-shorthand-classes": "error",
    },
  },
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/components/ui/**", "src/**/*.test.tsx", "src/**/*.stories.tsx"],
    rules: { "no-restricted-syntax": ["error", ...rawControlRestrictions] },
  },

  {
    files: ["src/**/*.test.{ts,tsx}"],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,
      // Shared assertion helpers.
      "vitest/expect-expect": ["error", { assertFunctionNames: ["expect", "expect*", "assert*"] }],
    },
  },
  { ...playwright.configs["flat/recommended"], files: ["e2e/**/*.ts"] },
  {
    // Helpers in e2e/helpers and local helpers that assert internally.
    files: ["e2e/**/*.ts"],
    rules: {
      "playwright/expect-expect": [
        "warn",
        { assertFunctionNames: ["expectText", "createAccount", "addCategory"] },
      ],
    },
  },
]);

export default eslintConfig;

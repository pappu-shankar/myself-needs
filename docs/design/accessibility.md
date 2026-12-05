# Accessibility

Applies to every module, not bolted on at the end.

**Related:** [components.md](./components.md) · [tokens.md](./tokens.md)

| Practice | Detail |
|---|---|
| Base UI primitives | They give keyboard navigation, focus trapping and ARIA roles — use them, or a native element, rather than hand-rolled interactive components |
| Page changes | A skip link, and focus moves to `main` after client-side navigation |
| Semantic HTML | Real heading hierarchy per page; `<label>` on every form field; `<table>` (via `DataTable`) for tabular data, not styled `<div>`s |
| Never color-alone | Finance gains/losses show a +/− sign and icon in addition to green/red; chart series get distinct shapes/patterns, not just hue |
| Keyboard | Visible focus states and full keyboard operability on every interactive element (nav, forms, tables, chart tooltips where feasible) |
| Form errors | Linked to their field via `aria-describedby`, plus a summary on failed submit |
| Contrast | WCAG AA minimum baked into the token file's color choices |

## Tooling

- `eslint-plugin-jsx-a11y` recommended rules in `eslint.config.mjs`.
- `vitest-axe` for components; `e2e/responsive.spec.ts` runs axe on core pages in light and dark and checks ten widths for sideways scrolling.

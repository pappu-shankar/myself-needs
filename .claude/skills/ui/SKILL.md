---
name: ui
description: Build or change a screen in this app with its page templates, tokens, controls and phone rules. Use for any new page, dialog, form, list or visual change.
---

# ui

Read `docs/design/components.md` (shared components and the page recipe) and `docs/rules/ui.md` first. The reference list page is `src/app/(protected)/finance/categories/`.

## Checklist

1. **Template:** `ListPage`, `DetailPage`, `FormPage`, `SettingsPage` or `DashboardPage` from `src/components/patterns/page-templates.tsx`. One `h1` per page.
2. **Loading:** a `loading.tsx` with the matching skeleton for every route that reads data.
3. **Lists:** search, status and sort live in the URL (`src/lib/list-params.ts`) only when the list can grow; otherwise `NoRecords` and `NoMatches`.
4. **Records:** `AddRecordDialog` and `RecordActions`. Archive is immediate with Undo; delete only when nothing refers to the record.
5. **Controls:** `NativeSelect`, `Textarea`, `Checkbox`, `Radio`, `Choice`, `FormField`; never the raw element. Lint enforces this.
6. **Colour and numbers:** tokens only (`success`, `warning`, `info`, `destructive`); changes in value use `GainLoss`; money and percent use `src/lib/format.ts`.
7. **Phone (under 768px):** a table keeps the name and folds the rest under it; targets are 44px; inputs 16px; nothing hover-only; no sideways scroll at 320px.
8. **Files:** under 400 lines; split into a server page, small client islands and pure functions.

## Verify

`pnpm lint`, `pnpm test`, and `pnpm e2e` (the layout test loads every route at ten widths and runs axe in light and dark). Look at the screen at 390px and 1280px, in both themes. Add the route to `e2e/responsive.spec.ts` if it is new and has no dynamic segment.

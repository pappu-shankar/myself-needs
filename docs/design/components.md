# Shared Components & Motion

**Related:** [tokens.md](./tokens.md) · [accessibility.md](./accessibility.md) · [../architecture/performance.md](../architecture/performance.md)

## Shared components (`components/ui`, shadcn style on Base UI)

| Need | Use |
|---|---|
| Button | `Button` (solid by default; `outline` for secondary; `loading`) |
| Text, select, long text | `Input`, `NativeSelect`, `Textarea`, inside `FormField` |
| Yes/no, one of few | `Checkbox`, `Radio`, `Choice`, `ChoiceGroup`; `Switch` only for instant settings |
| Views held in the URL | `SegmentedControl` |
| Overlays | `Dialog` (bottom sheet on phones), `ConfirmDialog`, `Sheet`, `Popover`, `DropdownMenu`, `Tooltip` |
| Feedback | `Alert`, `FormNotice`, `Spinner`, `Badge`, `EmptyState`, `Skeleton` |
| Data | `Card`, `StatTile`, `Table`, `DataTable`, `ChartCard`, `CursorPagination` |

## Page patterns (`components/patterns`)

| Need | Use |
|---|---|
| Page shape | `ListPage`, `DetailPage`, `FormPage`, `SettingsPage`, `DashboardPage` |
| List search, status and sort | `ListToolbar` with `src/lib/list-params.ts` |
| Empty list | `NoRecords` (nothing yet) or `NoMatches` (filtered out) |
| Add, edit, archive, delete | `AddRecordDialog`, `RecordActions` |
| Loading | `ListSkeleton`, `DetailSkeleton`, `FormSkeleton`, `DashboardSkeleton` |
| Long forms | `SaveBar`, `useFormDraft` (memory only: never put vault data in browser storage) |

`app/(protected)/finance/categories/` is the reference list page.

## Screens

| Width | Navigation |
|---|---|
| under 768px | top bar, four bottom tabs and "More" |
| 768–1023px | icon rail |
| 1024px and up | full sidebar, collapsible |

Navigation comes from `src/config/nav.ts` and `finance-nav.ts`. Touch targets are 44px, inputs use 16px text on phones, and nothing depends on hover.

One consistent icon set throughout (Lucide) — never mixed with another icon style.

## Motion as polish, not decoration

- Subtle hover/press states on every interactive element.
- Smooth Suspense-boundary transitions.
- Skeleton loaders shaped like the real layout, not generic spinners.
- Always respects `prefers-reduced-motion`.

## Charts

Use the `dataviz` skill when building any chart — palette and accessibility guidance so finance, health, and mood charts all read as one consistent system.

## Layout

Persistent sidebar/topbar nav across the 4 modules + dashboard. Every module page follows `PageHeader` + content-area structure.

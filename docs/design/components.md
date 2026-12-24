# Shared Components & Motion

**Related:** [tokens.md](./tokens.md) · [accessibility.md](./accessibility.md) · [../architecture/performance.md](../architecture/performance.md)

## Shared components (`components/ui`, shadcn style on Base UI)

| Need | Use |
|---|---|
| Button | `Button` (solid by default; `outline` for secondary; `loading`) |
| Text, select, long text | `Input`, `NativeSelect`, `Textarea`, inside `FormField` |
| Yes/no, one of few | `Checkbox`, `Radio`, `Choice`, `ChoiceGroup`; `Switch` only for instant settings |
| Views held in the URL | `SegmentedControl` |
| Overlays | `Dialog` (bottom sheet on phones), `ConfirmDialog`, `Sheet`, `Popover`, `DropdownMenu`, `Tooltip`; their shared surface, title and menu-row classes live in `src/components/ui/overlay-classes.ts` |
| Feedback | `Alert`, `FormNotice`, `Spinner`, `Badge`, `EmptyState` (a card of its own; frameless inside a `Card`), `Skeleton` (hidden for the first 150ms so a fast load never flashes one) |
| Change in value | `GainLoss` (sign, arrow and token colour; pass the formatted magnitude) |
| Data | `Card`, `StatTile` in a `StatStrip`, `Table`, `DataTable`, `ChartCard`, `CursorPagination` |
| A value against a limit, a trend | `Meter` (bar), `Sparkline` (line); both decorative, so state the figures in text beside them |
| Beside the main content | `FactsCard` (named figures), `TipCard` (one note), `NextCard` (what to do next), through `DetailPage`'s `aside` |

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
| under 768px | top bar, three bottom tabs, a central Quick add and "More" |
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

## Page recipe

1. **Template.** Browse a collection: `ListPage`. One record and its context: `DetailPage`. A long form: `FormPage` (`DetailPage`'s shape under the name of its purpose, ending in a `SaveBar` when it runs past a screen). Preferences: `SettingsPage`. A summary of many things: `DashboardPage`. Look at `app/(protected)/finance/categories/` first.
2. **Toolbar.** Add `ListToolbar` with `parseListParams` only when the list can grow without limit or has several useful filters. A short fixed list gets `ListPage` and the two empty states (`NoRecords`, `NoMatches`).
3. **Loading.** Every route that reads data has a `loading.tsx` using the skeleton that matches its template.
4. **Add, edit, archive, delete.** `AddRecordDialog` and `RecordActions`. A record that has history can only be archived, never deleted.
5. **Phones (under 768px).** A table keeps its name column and folds the rest under it (`hidden md:table-cell` for the column and `md:hidden` for the folded copy). Forms longer than a screen use `SaveBar`. Nothing depends on hover, and targets are 44px.
6. **Colour.** Never a palette class. Status: `success`, `warning`, `info`, `destructive`. A change in value: `GainLoss`.
7. **Controls.** `NativeSelect`, `Textarea`, `Checkbox`, `Radio`, `Choice`; never the raw element.
8. **Size.** A file over 400 lines becomes a server page, small client islands and pure functions.
9. **Percent and money.** `formatPercent` and `formatMoney` from `src/lib/format.ts`; never a local formatter.

## Notices and instant updates

- `useNotify()` (`components/shell/notices.tsx`) shows a short message (under the top bar on a phone, bottom right from tablet up): errors are announced at once, "Undo" stays nine seconds. There are no other toasts.
- `useOptimisticAction()` (`src/lib/use-optimistic-action.ts`) updates the screen immediately, calls the server action, and on a refusal puts the old value back and shows the reason. For one-tap changes only.
- Search group headings live in `src/lib/search-labels.ts`.

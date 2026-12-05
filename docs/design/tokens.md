# Design Tokens

**Related:** [components.md](./components.md) · [accessibility.md](./accessibility.md) · [../architecture/performance.md](../architecture/performance.md) (theming)

## Direction

Premium, not default shadcn/Tailwind out-of-the-box. Every token is a CSS variable in `src/app/globals.css` (Tailwind v4 `@theme`).

| Token | Choice | Rationale |
|---|---|---|
| Color | A considered neutral scale + one deliberate accent color | Not shadcn's default zinc/slate-and-blue |
| Spacing | Consistent scale, generous whitespace | Cramped density reads as generic, not premium |
| Radius/shadow | Restrained, soft elevation system on cards | Harsh borders read as a template, not a designed product |
| Light/dark | Both designed on their own terms from day one | Not one mode inverted from the other — this is a daily-use tool |

## Typography

One high-quality sans-serif (Inter or Geist) via `next/font` (self-hosted, no external font-loading jank).

**Signature detail:** every number in the app uses **tabular/lining numerals**. Columns of financial figures aligning perfectly is a large part of what makes a finance app read as premium vs. generic — apply via the numeric font-feature setting on every `StatTile`, `DataTable` cell, and chart label.

## Tokens in use

| Group | Names | Rule |
|---|---|---|
| Status | `success`, `warning`, `info`, `destructive`, `gain`, `loss`, each with `-soft` | Never a palette class; always paired with a sign, icon or word |
| Borders | `border`, `border-strong` | `border-strong` for hover and unchecked controls |
| Radius | controls `lg`, menu items `md`, cards and menus `xl`, dialogs and sheets `2xl` | No bare `rounded` |
| Elevation | `shadow-xs` cards, `sm` active segment, `md` menus, `lg` modals | |
| Layers | `z-sticky` 10, `z-sidebar` 20, `z-header` 30, `z-overlay` 40, `z-modal` 50, `z-popover` 60, `z-toast` 70 | No numeric z-index |
| Motion | 120ms hover, 150–200ms menus and dialogs, 300ms sheet enter; `ease-standard/enter/exit` | Reduced motion turns it off |
| Widths | `max-w-page` 80rem, `max-w-form` 32rem | |
| Fixed bars | `--tab-bar`, `--nav-width` | Offset fixed and sticky bars with these |

Theme: Light, Dark or System (`components/shell/theme-toggle.tsx`).

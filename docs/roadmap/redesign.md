# Re-design

| Phase | Focus | Status |
|---|---|---|
| 0 | Fix confirmed bugs, commit unfinished work | Done |
| 1 | Lint, formatting, layer rules, `verify`, CI | Done; CI has not yet run on GitHub |
| 2 | One module layout and public entry points | Done; some health and finance schemas still sit in `actions/` |
| 3 | One action style, queries in `db/`, bounded query counts | Done; no new pagination was needed beyond what pages already had |
| 4 | Design system, responsive shell, page patterns; categories as reference | Done; awaiting review of the reference page |
| 5 | Move every page to the patterns | Done: 58 routes pass the layout and accessibility checks at ten widths; lists with search, filters and sort in the URL; loading states; phone layouts; the largest files split. `app/` files over 400 lines: none |
| 6 | Quick capture, instant dose and goal updates, archive with Undo, search across every record, calendar, import transfers and saved mappings | Done |
| 7 | Project skills, rules, working notes, docs checked by `pnpm verify` | Done |

Carried into Phase 5:

- `eslint-suppressions.json` (mostly raw `<select>` and checkboxes) and `src/test/baselines/` (long files, local percent formatters).
- Long forms do not use `SaveBar` or drafts yet.
- A combobox for long option lists.

Open findings: [../process/findings.md](../process/findings.md).

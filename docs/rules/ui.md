# UI rules

Checked by tools: raw controls, palette colours, numeric z-index, pixel values, accessibility rules, no sideways scroll at ten widths, axe in light and dark (`eslint.config.mjs`, `e2e/responsive.spec.ts`). These are the ones nothing checks.

- **Look at it.** A screen is not done until you have seen it at 390px and 1280px, in light and dark.
- **One way to do each thing.** If a pattern exists in `src/components/patterns` or `src/components/ui`, use it; if it almost fits, extend it rather than copying it.
- **Say what happened.** After a save, show a short notice. After an archive, offer Undo. After a failure, say why in words a person can act on. No toast beyond the notice bar.
- **Colour never carries meaning alone.** A gain or loss has a sign and an arrow; a status has a word or icon.
- **Empty is a state.** "Nothing yet" offers the first step; "nothing matches" offers to clear the filter. Never a blank page.
- **Phones first for actions.** The thing someone does daily is reachable with one thumb: a sheet from the bottom, a 44px target, no hover.
- **Do not hide data to fit.** On a phone fold a column under the name; do not drop it.
- **Wording:** plain, short, no jargon where a word will do. Buttons say what they do ("Log expense", not "Submit").
- **Destructive means typed or confirmed.** Delete confirms; permanent loss asks for the name.
- **Loading is part of the page.** Every route that reads data has a skeleton in the page's own shape.

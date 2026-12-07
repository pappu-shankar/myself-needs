/**
 * Class names and raw elements the design system does not allow, each with a
 * message saying what to use instead. Patterns match one class, with any
 * variants in front (`md:hover:`) and an optional `!`.
 */
const VARIANTS = "^(?:.*:)?!?";
const END = "!?$";
const PALETTE =
  "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";

export const designSystemRestrictions = [
  {
    pattern: `${VARIANTS}-?[a-z]+(?:-[a-z]+)*-\\[-?\\d{2,}(?:\\.\\d+)?px\\]${END}`,
    message: "Pixel value: use the spacing scale or add a named token in globals.css.",
  },
  {
    pattern: `${VARIANTS}-?[a-z]+(?:-[a-z]+)*-\\[-?\\d+(?:\\.\\d+)?(?:vh|vw)\\]${END}`,
    message: "vh/vw is clipped by mobile browser bars: use dvh.",
  },
  { pattern: `${VARIANTS}(?:min-|max-)?h-screen${END}`, message: "Use h-dvh or min-h-dvh." },
  {
    pattern: `${VARIANTS}-?z-(?:[1-9]\\d*|\\[\\d+\\])${END}`,
    message:
      "Numeric z-index: use z-sticky, z-sidebar, z-header, z-overlay, z-modal, z-popover or z-toast.",
  },
  {
    pattern: `${VARIANTS}(?:text|bg|border|ring|fill|stroke|from|to|via|outline|decoration)-${PALETTE}-\\d{2,3}(?:/\\d+)?${END}`,
    message:
      "Palette colour: use a token (success, warning, info, gain, loss, destructive, muted).",
  },
  {
    pattern: `${VARIANTS}rounded(?:-[trblse]{1,2})?${END}`,
    message: "Bare rounded: say which radius (rounded-md, -lg, -xl, -2xl, -full).",
  },
];

const control = (selector, message) => ({ selector, message });

export const rawControlRestrictions = [
  control(
    "JSXOpeningElement[name.name='select']",
    "Raw <select>: use NativeSelect from components/ui.",
  ),
  control(
    "JSXOpeningElement[name.name='textarea']",
    "Raw <textarea>: use Textarea from components/ui.",
  ),
  control(
    "JSXOpeningElement[name.name=/^(input|Input)$/] > JSXAttribute[name.name='type'][value.value=/^(checkbox|radio)$/]",
    "Raw checkbox or radio: use Checkbox, Radio or Choice from components/ui.",
  ),
];

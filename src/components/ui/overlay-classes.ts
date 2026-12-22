/*
 * The look of every overlay, in one place, so Dialog, ConfirmDialog, Sheet,
 * DropdownMenu and Popover stay one family (docs/design/tokens.md: radius,
 * elevation, layers and motion).
 *
 * Overlays sit on `popover`: white in light, one step lighter than `card` in dark,
 * where a shadow alone does not lift a surface.
 */

/** The dimmed, blurred page behind a modal. */
export const SCRIM_CLASSES =
  "fixed inset-0 isolate z-overlay bg-scrim supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:duration-200 data-open:ease-enter data-open:fade-in-0 data-closed:animate-out data-closed:duration-150 data-closed:ease-exit data-closed:fade-out-0";

/** A modal's surface: `lg` elevation. Each shape adds its own hairline edge. */
const MODAL_SURFACE = "z-modal bg-popover text-sm text-popover-foreground shadow-lg outline-none";

/** A bottom sheet on phones, a centred `2xl` box from `sm` up. Both scroll. */
export const MODAL_CLASSES = `${MODAL_SURFACE} fixed inset-x-0 bottom-0 grid border max-h-[calc(100dvh-2rem)] w-full gap-5 overflow-y-auto rounded-t-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-6 data-open:animate-in data-open:ease-enter data-open:fade-in-0 data-open:slide-in-from-bottom-4 max-sm:data-open:duration-300 sm:data-open:duration-200 sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95 data-closed:animate-out data-closed:ease-exit data-closed:fade-out-0 data-closed:slide-out-to-bottom-4 max-sm:data-closed:duration-200 sm:data-closed:duration-150 sm:data-closed:slide-out-to-bottom-0 sm:data-closed:zoom-out-95`;

/** A panel from an edge. The side adds its own position and slide. */
export const SHEET_CLASSES = `${MODAL_SURFACE} fixed flex flex-col gap-5 overflow-y-auto p-5 sm:p-6 data-open:animate-in data-open:duration-300 data-open:ease-enter data-closed:animate-out data-closed:duration-200 data-closed:ease-exit`;

/** Title and description of a modal or sheet. */
export const MODAL_TITLE_CLASSES =
  "pr-10 font-heading text-lg leading-snug font-semibold tracking-tight";
export const MODAL_DESCRIPTION_CLASSES = "leading-relaxed text-muted-foreground";

/** Where a modal's close button sits: aligned with the title's first line. */
export const MODAL_CLOSE_CLASSES = "absolute top-4 right-4";

/** Footer buttons: stacked, primary first, on phones; a right-aligned row from `sm`. */
export const MODAL_FOOTER_CLASSES = "flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end";

/** A menu or popover: `xl` radius, `md` elevation, 150ms in and 100ms out. */
export const FLOATING_CLASSES =
  "max-h-(--available-height) origin-(--transform-origin) overflow-y-auto rounded-xl border bg-popover text-popover-foreground shadow-md outline-none data-[side=bottom]:slide-in-from-top-1 data-[side=inline-end]:slide-in-from-left-1 data-[side=inline-start]:slide-in-from-right-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 data-open:animate-in data-open:duration-150 data-open:ease-enter data-open:fade-in-0 data-open:zoom-in-[0.96] data-closed:animate-out data-closed:overflow-hidden data-closed:duration-100 data-closed:ease-exit data-closed:fade-out-0 data-closed:zoom-out-[0.96]";

/**
 * One row of a menu: `md` radius, a neutral highlight, 44px tall on touch.
 * Destructive rows keep their colour and highlight in `destructive-soft`.
 */
export const MENU_ITEM_CLASSES =
  "relative flex min-h-9 cursor-default items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm outline-hidden select-none focus:bg-foreground/8 focus:text-foreground pointer-coarse:min-h-11 data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

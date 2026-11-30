/** The states every text-like control shares, so input, select and textarea match. */
export const controlClasses =
  "w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:border-border-strong focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:hover:border-input aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive-soft md:text-sm dark:bg-input/30";

/** 36px, or 44px where the pointer is a finger. */
export const controlHeight = "h-9 pointer-coarse:h-11";

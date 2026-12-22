"use client";

import * as React from "react";
import { Tabs } from "@base-ui/react/tabs";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Alert } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { quickCaptureOptionsAction } from "./options-action";
import { CheckinForm, ExpenseForm, GoalForm, MetricForm } from "./forms";
import { TAB_LABEL, type QuickCaptureOptions, type QuickTab } from "./types";

type Loaded =
  { status: "loading" } | { status: "error" } | { status: "ready"; options: QuickCaptureOptions };

/**
 * A bottom sheet on phones and a centred panel from `md` up. The pickers are
 * fetched each time it opens, so they always match the vault being viewed.
 */
export function QuickCapturePanel({
  open,
  onOpenChange,
  tabs,
  tab,
  onTabChange,
  returnFocusTo,
  openCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tabs: QuickTab[];
  tab: QuickTab;
  onTabChange: (tab: QuickTab) => void;
  /** Where focus goes on close: the element that opened the panel, if any. */
  returnFocusTo: HTMLElement | null;
  /** Counts opens, so each one fetches afresh. */
  openCount: number;
}) {
  const [fetched, setFetched] = React.useState<{ key: string; result: Loaded } | null>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const tabsKey = tabs.join(",");
  const key = `${openCount}:${tabsKey}`;
  const loaded: Loaded = fetched?.key === key ? fetched.result : { status: "loading" };

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    quickCaptureOptionsAction(tabsKey.split(",") as QuickTab[]).then(
      (options) => !cancelled && setFetched({ key, result: { status: "ready", options } }),
      () => !cancelled && setFetched({ key, result: { status: "error" } }),
    );
    return () => {
      cancelled = true;
    };
  }, [open, key, tabsKey]);

  // Focus goes to the first field once the form exists, unless the person has
  // already moved to something else (a different tab, say).
  const ready = loaded.status === "ready";
  React.useEffect(() => {
    if (!open || !ready) return;
    const body = bodyRef.current;
    const active = document.activeElement;
    const untouched =
      !active ||
      active === document.body ||
      active.getAttribute("role") === "tab" ||
      active.getAttribute("data-slot") === "sheet-content";
    if (!untouched) return;
    body?.querySelector<HTMLElement>("[role='tabpanel'] :is(input, select, textarea)")?.focus();
  }, [open, ready]);

  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        title="Quick add"
        finalFocus={() => returnFocusTo ?? true}
        className={cn(
          "px-4 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[calc(100%-2rem)] md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:p-6",
          "md:data-open:slide-in-from-bottom-0 md:data-closed:slide-out-to-bottom-0",
        )}
      >
        <div ref={bodyRef} className="flex min-w-0 flex-col gap-4">
          <Tabs.Root
            value={tab}
            onValueChange={(value) => onTabChange(value as QuickTab)}
            className="flex min-w-0 flex-col gap-4"
          >
            <Tabs.List
              aria-label="What to add"
              className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1"
            >
              {tabs.map((value) => (
                <Tabs.Tab
                  key={value}
                  value={value}
                  className="min-h-11 min-w-0 truncate rounded-md px-2 text-sm font-medium text-muted-foreground focus-ring transition-colors md:min-h-9 data-active:bg-background data-active:text-foreground data-active:shadow-sm"
                >
                  {TAB_LABEL[value]}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {loaded.status === "loading" && (
              <div role="status" className="flex items-center gap-2 py-6 text-muted-foreground">
                <Spinner /> Loading…
              </div>
            )}
            {loaded.status === "error" && (
              <Alert variant="error">Couldn’t load the options. Close this and try again.</Alert>
            )}
            {loaded.status === "ready" &&
              tabs.map((value) => (
                <Tabs.Panel key={value} value={value} className="min-w-0 outline-none">
                  {value === "expense" && <ExpenseForm options={loaded.options} onDone={close} />}
                  {value === "metric" && <MetricForm options={loaded.options} onDone={close} />}
                  {value === "checkin" && <CheckinForm onDone={close} />}
                  {value === "goal" && <GoalForm options={loaded.options} onDone={close} />}
                </Tabs.Panel>
              ))}
          </Tabs.Root>
        </div>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { PreviewCard } from "@base-ui/react/preview-card";
import { cn } from "@/lib/utils";

/** A pointer rests this long before the sub-pages open, and has this long to
 * come back before they close. Base UI keeps them open while it travels over. */
const OPEN_DELAY = 100;
const CLOSE_DELAY = 300;

/**
 * The sub-pages of a section while the sidebar is an icon rail. The trigger is
 * still the section's link, so a press or Enter goes there; the section's own
 * navigation lists the same sub-pages for keyboard and touch.
 */
export function SidebarFlyout({
  label,
  links,
  trigger,
}: {
  label: string;
  links: ReadonlyArray<{ href: string; label: string }>;
  trigger: React.ReactElement<Record<string, unknown>>;
}) {
  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger render={trigger} delay={OPEN_DELAY} closeDelay={CLOSE_DELAY} />
      <PreviewCard.Portal>
        <PreviewCard.Positioner side="right" align="start" sideOffset={12} className="z-popover">
          <PreviewCard.Popup
            className={cn(
              "min-w-44 origin-(--transform-origin) rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-md",
              "data-open:animate-in data-open:duration-150 data-open:ease-enter data-open:fade-in-0 data-open:slide-in-from-left-1",
              "data-closed:animate-out data-closed:duration-100 data-closed:ease-exit data-closed:fade-out-0",
            )}
          >
            <p className="px-2.5 py-1 text-xs font-medium text-muted-foreground">{label}</p>
            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block rounded-md px-2.5 py-2 text-sm focus-ring hover:bg-accent hover:text-accent-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}

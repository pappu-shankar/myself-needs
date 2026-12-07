"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { searchAction } from "./search-action";
import type { SearchResult } from "@/types/search";
import type { SpaceModule } from "@/modules/core/auth/spaces-store";
import { navDestinations } from "@/config/nav";
import {
  Autocomplete,
  AutocompleteBackdrop,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompletePositioner,
  AutocompletePortal,
} from "@/components/ui/autocomplete";

const TYPE_LABEL: Record<string, string> = {
  account: "Accounts",
  category: "Categories",
  transaction: "Transactions",
  recurring_rule: "Recurring rules",
  insurance: "Insurance",
  holding: "Investments",
  scheme_template: "Scheme templates",
  metric: "Health metrics",
  medication: "Medications",
  routine: "Gym routines",
  exercise: "Exercises",
  goal: "Goals",
  house_project: "House projects",
  room: "Rooms",
};

interface SearchGroup {
  label: string;
  items: SearchResult[];
}

function groupResults(results: SearchResult[]): SearchGroup[] {
  const byType = new Map<string, SearchResult[]>();
  for (const result of results) {
    const bucket = byType.get(result.type);
    if (bucket) bucket.push(result);
    else byType.set(result.type, [result]);
  }
  return Array.from(byType.entries()).map(([type, items]) => ({
    label: TYPE_LABEL[type] ?? type,
    items,
  }));
}

export function SearchPalette({
  open,
  onOpenChange,
  enabledModules = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enabledModules?: readonly SpaceModule[] | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      searchAction(query).then(setResults);
    }, 200);
    return () => clearTimeout(timeout);
  }, [query]);

  // Pages come first, straight from the nav tree; records follow from the server.
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const pages = navDestinations(enabledModules)
      .filter((destination) => destination.label.toLowerCase().includes(needle))
      .map((destination) => ({
        id: destination.href,
        type: "page",
        label: destination.label,
        href: destination.href,
      }));
    return [
      ...(pages.length > 0 ? [{ label: "Go to", items: pages as unknown as SearchResult[] }] : []),
      ...groupResults(results),
    ];
  }, [query, results, enabledModules]);

  function goTo(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <Autocomplete
      items={groups}
      open={open}
      onOpenChange={onOpenChange}
      value={query}
      onValueChange={setQuery}
    >
      <AutocompletePortal>
        <AutocompleteBackdrop />
        {/* The positioner writes inline left/top for an anchor; this palette is centred
            on the screen instead, so ours must win. */}
        <AutocompletePositioner
          // Without an anchor Base UI never positions the panel and leaves it invisible.
          anchor={() => document.body}
          className="fixed! top-[max(1rem,10%)]! left-1/2! w-[calc(100vw-1rem)] max-w-lg -translate-x-1/2 transform-none!"
        >
          <AutocompletePopup>
            <div className="border-b p-2">
              <AutocompleteInput placeholder="Search accounts, holdings, goals, exercises…" />
            </div>
            <AutocompleteEmpty>
              {query.trim()
                ? "No results"
                : "Type to search across finance, health, mental, and plans"}
            </AutocompleteEmpty>
            <AutocompleteList>
              {(group: SearchGroup) => (
                <AutocompleteGroup key={group.label} items={group.items}>
                  <AutocompleteGroupLabel>{group.label}</AutocompleteGroupLabel>
                  {group.items.map((item) => (
                    <AutocompleteItem
                      key={`${item.type}-${item.id}`}
                      value={item}
                      onClick={() => goTo(item.href)}
                    >
                      <span className="font-medium">{item.label}</span>
                      {item.subtitle && (
                        <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                      )}
                    </AutocompleteItem>
                  ))}
                </AutocompleteGroup>
              )}
            </AutocompleteList>
          </AutocompletePopup>
        </AutocompletePositioner>
      </AutocompletePortal>
    </Autocomplete>
  );
}

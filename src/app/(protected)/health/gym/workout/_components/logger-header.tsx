"use client";

import { Ellipsis, Trash2 } from "lucide-react";
import { formatDuration } from "@/modules/health/contracts";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { elapsedSec } from "../_lib/format";
import { useNow } from "../_hooks/clock";

function Elapsed({ startedAt }: { startedAt: string }) {
  const now = useNow();
  return (
    <span>
      <span className="sr-only">Elapsed </span>
      {now === 0 ? "–:––" : formatDuration(elapsedSec(startedAt, now))}
    </span>
  );
}

/** Workout name, elapsed time and set count, with Finish and the options menu. */
export function LoggerHeader({
  name,
  startedAt,
  done,
  total,
  saving,
  onFinish,
  onDiscard,
}: {
  name: string;
  startedAt: string;
  done: number;
  total: number;
  saving: boolean;
  onFinish: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight">{name}</h1>
        <p className="mt-1 flex flex-wrap gap-x-2 text-sm text-muted-foreground tabular-nums">
          <Elapsed startedAt={startedAt} />
          <span aria-hidden="true">·</span>
          <span>
            {done} / {total} sets
          </span>
          {saving && <span>· Saving…</span>}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button type="button" variant="default" className="h-10 px-4" onClick={onFinish}>
          Finish
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10"
                aria-label="Workout options"
              />
            }
          >
            <Ellipsis aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem variant="destructive" onClick={onDiscard}>
              <Trash2 aria-hidden="true" />
              Discard workout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

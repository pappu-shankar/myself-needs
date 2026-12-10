"use client";

import Link from "next/link";
import {
  dismissInsightAction,
  type DismissInsightState,
} from "@/modules/finance/actions/domain/insights";
import type { Insight } from "@/modules/finance";
import { FormNotice } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: DismissInsightState = {};

const SEVERITY_VARIANT = {
  critical: "destructive",
  action: "default",
  warning: "secondary",
  info: "outline",
} as const;

const SEVERITY_LABEL = {
  critical: "Critical",
  action: "Action needed",
  warning: "Warning",
  info: "Info",
} as const;

export function InsightRow({ insight }: { insight: Insight }) {
  const [state, formAction, isPending] = useSafeActionState(dismissInsightAction, initialState);

  return (
    <li className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-0">
      <div>
        <div className="mb-1 flex items-center gap-2">
          <Badge variant={SEVERITY_VARIANT[insight.severity]}>
            {SEVERITY_LABEL[insight.severity]}
          </Badge>
        </div>
        <p className="text-sm">{insight.message}</p>
        <Link
          href={insight.link}
          className="inline-flex min-h-6 items-center text-sm text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11"
        >
          View
        </Link>
      </div>
      <div>
        <form action={formAction}>
          <input type="hidden" name="id" value={insight.id} />
          <Button type="submit" variant="ghost" size="sm" loading={isPending}>
            Dismiss
          </Button>
        </form>
        <FormNotice error={state.error} className="mt-1" />
      </div>
    </li>
  );
}

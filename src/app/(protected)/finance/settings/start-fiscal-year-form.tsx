"use client";

import { useRouter } from "next/navigation";
import { startFiscalYearAction } from "@/modules/finance/actions/config/tax";
import type { ActionState } from "@/modules/core/action/types";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: ActionState<{ fiscalYear: string }> = {};

/** Creates an FY by copying the most recent FY's tax settings and slabs, then switches to it. */
export function StartFiscalYearForm({
  candidates,
  defaultValue,
  copyFrom,
}: {
  candidates: string[];
  defaultValue: string;
  copyFrom: string;
}) {
  const [state, formAction, isPending] = useSafeActionState(startFiscalYearAction, initialState);
  const router = useRouter();
  useActionSuccess(state, (data) => {
    if (data) router.push(`/finance/settings?fy=${data.fiscalYear}`);
  });

  if (candidates.length === 0) return null;

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <label htmlFor="start-fiscal-year" className="text-sm">
        Start FY
      </label>
      <NativeSelect id="start-fiscal-year" name="fiscalYear" defaultValue={defaultValue}>
        {candidates.map((fy) => (
          <option key={fy} value={fy}>
            {fy}
          </option>
        ))}
      </NativeSelect>
      <Button type="submit" size="sm" variant="outline" loading={isPending}>
        Start
      </Button>
      <span className="text-xs text-muted-foreground">
        Copies FY {copyFrom}&apos;s settings and slabs — then edit what that year&apos;s budget
        changed.
      </span>
      <FormNotice error={state.error} className="w-full" />
    </form>
  );
}

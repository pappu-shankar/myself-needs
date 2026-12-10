"use client";

import { useRef, useState } from "react";
import {
  updateInsightsSettingsAction,
  type UpdateInsightsSettingsState,
} from "@/modules/finance/actions/config/insights";
import type { getInsightsSettingsView } from "@/modules/finance";
import { useActionSuccess } from "@/lib/use-action-success";
import { FormNotice } from "@/components/ui/alert";
import { SaveBar } from "@/components/patterns/save-bar";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { useSafeActionState } from "@/lib/use-safe-action-state";

type InsightsSettings = ReturnType<typeof getInsightsSettingsView>;

const initialState: UpdateInsightsSettingsState = {};

function NumberField({
  label,
  name,
  defaultValue,
  hint,
}: {
  label: string;
  name: keyof InsightsSettings;
  defaultValue: number;
  hint?: string;
}) {
  return (
    <FormField label={label} htmlFor={name} required hint={hint}>
      <Input
        type="number"
        step="any"
        name={name}
        id={name}
        defaultValue={defaultValue}
        className="tabular-nums"
      />
    </FormField>
  );
}

export function InsightsSettingsForm({ settings }: { settings: InsightsSettings }) {
  const [state, formAction, isPending] = useSafeActionState(
    updateInsightsSettingsAction,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  useActionSuccess(state, () => setDirty(false));
  const formKey = [
    settings.creditUtilizationThresholdPercent,
    settings.idleCashMonthsMultiple,
    settings.staleValuationDays,
    settings.recurringPileupThreshold,
    settings.budgetHeadroomPercent,
    settings.ltcgApproachingPercent,
    settings.goalDriftPercent,
    settings.concentrationPercent,
    settings.staleFxRateDays,
  ].join(",");

  return (
    <form
      key={formKey}
      ref={formRef}
      action={formAction}
      onChange={() => setDirty(true)}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <NumberField
        label="Credit utilization threshold %"
        name="creditUtilizationThresholdPercent"
        defaultValue={settings.creditUtilizationThresholdPercent}
      />
      <NumberField
        label="Idle cash — months of expenses"
        name="idleCashMonthsMultiple"
        defaultValue={settings.idleCashMonthsMultiple}
      />
      <NumberField
        label="Stale valuation (days)"
        name="staleValuationDays"
        defaultValue={settings.staleValuationDays}
      />
      <NumberField
        label="Recurring pile-up threshold"
        name="recurringPileupThreshold"
        defaultValue={settings.recurringPileupThreshold}
        hint="Unconfirmed occurrences of a recurring rule before flagging"
      />
      <NumberField
        label="Budget headroom %"
        name="budgetHeadroomPercent"
        defaultValue={settings.budgetHeadroomPercent}
        hint="Flag a budget when spend is under (100 − this)% of its limit"
      />
      <NumberField
        label="LTCG approaching %"
        name="ltcgApproachingPercent"
        defaultValue={settings.ltcgApproachingPercent}
        hint="% of your LTCG exemption used before flagging"
      />
      <NumberField
        label="Goal drift %"
        name="goalDriftPercent"
        defaultValue={settings.goalDriftPercent}
        hint="Percentage-point gap between pace and funding before flagging"
      />
      <NumberField
        label="Concentration threshold %"
        name="concentrationPercent"
        defaultValue={settings.concentrationPercent}
        hint="Flag when one institution holds more than this % of assets"
      />
      <NumberField
        label="Stale FX rate (days)"
        name="staleFxRateDays"
        defaultValue={settings.staleFxRateDays}
        hint="Days before a foreign-currency rate is flagged as stale"
      />
      <FormNotice error={state.error} className="sm:col-span-2" />
      <div className="sm:col-span-2">
        <SaveBar
          dirty={dirty}
          pending={isPending}
          onDiscard={() => {
            formRef.current?.reset();
            setDirty(false);
          }}
          saveLabel="Save thresholds"
        />
      </div>
    </form>
  );
}

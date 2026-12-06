"use client";

import type { ColumnMapping } from "@/modules/finance/contracts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";

const FIELDS = [
  ["Date column", "date"],
  ["Description / Narration", "description"],
  ["Amount (one signed column)", "amount"],
  ["Debit / Withdrawal", "debit"],
  ["Credit / Deposit", "credit"],
  ["Balance (optional)", "balance"],
  ["Reference (optional)", "reference"],
] as const;

/** Shown when the file's columns were not recognised; the choice is remembered for next time. */
export function ColumnMappingCard({
  headers,
  mapping,
  onChange,
  onApply,
}: {
  headers: string[];
  mapping: Partial<ColumnMapping>;
  onChange: (field: (typeof FIELDS)[number][1], value: string) => void;
  onApply: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Map columns</CardTitle>
        <CardDescription>
          Choose which column holds what. Use either one amount column or separate debit and credit
          columns. Your choice is remembered for files with the same columns.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([label, field]) => (
            <MappingSelect
              key={field}
              label={label}
              field={field}
              headers={headers}
              value={mapping[field]}
              onChange={(value) => onChange(field, value)}
            />
          ))}
        </div>
        <div>
          <Button onClick={onApply}>Parse with this mapping</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MappingSelect({
  label,
  field,
  headers,
  value,
  onChange,
}: {
  label: string;
  field: string;
  headers: string[];
  value?: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={`mapping-${field}`}>
      <NativeSelect
        id={`mapping-${field}`}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full"
      >
        <option value="">— skip —</option>
        {headers.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </NativeSelect>
    </FormField>
  );
}

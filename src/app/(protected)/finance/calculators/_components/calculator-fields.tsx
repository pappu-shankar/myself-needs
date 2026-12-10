"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/format";

/** A calculator works in rupees the user typed; it reads no stored money. */
export const CALCULATOR_CURRENCY = "INR";

export const money = (minor: number) => formatMoney({ minor, currency: CALCULATOR_CURRENCY });

/** A typed number kept inside [min, max]; anything unreadable becomes `min`. */
export function toBounded(raw: string, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function NumberField({
  label,
  id,
  value,
  onChange,
  min = 0,
  max,
  hint,
}: {
  label: string;
  id: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  hint?: string;
}) {
  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <Input
        type="number"
        step="any"
        id={id}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(toBounded(e.target.value, min, max))}
        className="tabular-nums"
      />
    </FormField>
  );
}

export function CalculatorCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">{title}</CardTitle>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export const FIELD_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-3";

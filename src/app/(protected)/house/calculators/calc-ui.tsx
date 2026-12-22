"use client";

import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { formatNumber, parseNumber } from "@/modules/house/contracts";

/** A typed number kept as text so a blank field stays blank (never NaN or 0). */
export function NumberField({
  label,
  id,
  value,
  onChange,
  hint,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (next: string) => void;
  hint?: string;
}) {
  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="tabular-nums"
      />
    </FormField>
  );
}

export const num = parseNumber;

export function fmt(n: number | null | undefined, unit?: string, decimals = 2): string {
  const s = formatNumber(n, decimals);
  if (s === "") return "—";
  return unit ? `${s} ${unit}` : s;
}

export function CalcCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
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

export function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold wrap-break-word tabular-nums">{value}</p>
    </div>
  );
}

export function Results({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-live="polite">
      {children}
    </div>
  );
}

export const FIELD_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2";

import * as React from "react";
import { cn } from "@/lib/utils";

/* Native inputs styled in globals.css: keyboard, forms and screen readers come free. */

export function Checkbox(props: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="checkbox" data-slot="checkbox" {...props} />;
}

export function Radio(props: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="radio" data-slot="radio" {...props} />;
}

interface ChoiceProps extends Omit<React.ComponentProps<"input">, "type"> {
  type?: "checkbox" | "radio";
  label: React.ReactNode;
  description?: React.ReactNode;
}

/** A checkbox or radio with its label, where the whole row is the target. */
export function Choice({
  type = "checkbox",
  label,
  description,
  className,
  ...props
}: ChoiceProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2 py-1 text-sm has-disabled:cursor-not-allowed pointer-coarse:py-3",
        className,
      )}
    >
      <input type={type} className="mt-0.5" {...props} />
      <span className="flex flex-col gap-0.5">
        <span>{label}</span>
        {description && <span className="text-xs text-muted-foreground">{description}</span>}
      </span>
    </label>
  );
}

export function ChoiceGroup({
  legend,
  className,
  children,
  ...props
}: { legend: React.ReactNode } & React.ComponentProps<"fieldset">) {
  return (
    <fieldset className={cn("flex flex-col gap-1", className)} {...props}>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      {children}
    </fieldset>
  );
}

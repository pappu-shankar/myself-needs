import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";
import { controlClasses, controlHeight } from "./control";

interface InputProps extends React.ComponentProps<"input"> {
  /** Optional trailing adornment (e.g. a show/hide password toggle). Opt-in — omitting it renders exactly as before. */
  trailingIcon?: React.ReactNode;
}

function Input({ className, type, trailingIcon, ...props }: InputProps) {
  const inputEl = (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        controlClasses,
        controlHeight,
        "py-1 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        trailingIcon && "pr-8",
        className,
      )}
      {...props}
    />
  );

  if (!trailingIcon) return inputEl;

  return (
    <div className="relative w-full">
      {inputEl}
      <div className="absolute inset-y-0 right-1 flex items-center">{trailingIcon}</div>
    </div>
  );
}

export { Input };

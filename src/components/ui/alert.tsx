import * as React from "react";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { SIGNED_OUT_MESSAGE } from "@/modules/core/action/types";
import { SignInAgainLink } from "@/components/ui/sign-in-again-link";

const VARIANTS = {
  info: { icon: InfoIcon, classes: "bg-info-soft [&>svg]:text-info" },
  success: { icon: CircleCheckIcon, classes: "bg-success-soft [&>svg]:text-success" },
  warning: { icon: TriangleAlertIcon, classes: "bg-warning-soft [&>svg]:text-warning" },
  error: { icon: CircleAlertIcon, classes: "bg-destructive-soft [&>svg]:text-destructive" },
} as const;

/**
 * Inline feedback. Errors interrupt screen readers; everything else is polite.
 * The icon carries the meaning too, so colour is never the only signal.
 */
export function Alert({
  variant = "info",
  title,
  className,
  children,
  ...props
}: {
  variant?: keyof typeof VARIANTS;
  title?: React.ReactNode;
} & Omit<React.ComponentProps<"div">, "title">) {
  const { icon: Icon, classes } = VARIANTS[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm", classes, className)}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-0.5">
        {title && <p className="font-medium">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

/**
 * The one place a form says what went wrong. Renders nothing when there is no
 * error. After a save made once the session had ended it also links to sign in
 * again: inside a dialog, that link is the only one the person can reach.
 */
export function FormNotice({ error, className }: { error?: string | null; className?: string }) {
  if (!error) return null;
  return (
    <Alert variant="error" className={className}>
      {error}
      {error === SIGNED_OUT_MESSAGE && (
        <>
          {" "}
          <SignInAgainLink />
        </>
      )}
    </Alert>
  );
}

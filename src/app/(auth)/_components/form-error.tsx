/**
 * A form-level error summary for the auth forms. Credential errors are
 * deliberately generic (no "which field was wrong"), so they belong to the
 * whole form rather than to one input. Rendered empty when there is no error
 * so the live region already exists when the message arrives.
 */
export function FormError({ message, id }: { message?: string; id?: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive empty:hidden"
    >
      {message ?? ""}
    </p>
  );
}

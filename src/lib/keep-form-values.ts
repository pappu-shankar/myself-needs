/**
 * A form `ref` that stops React from resetting the form when its action
 * returns, so a refused save keeps what was typed and chosen (a reset puts a
 * select back on its first option). Only for forms that close or unmount on
 * success. A native listener, because React ignores events fired while it
 * commits, which is when it resets.
 */
export function keepFormValues(form: HTMLFormElement | null) {
  if (!form) return;
  const cancel = (event: Event) => event.preventDefault();
  form.addEventListener("reset", cancel);
  return () => form.removeEventListener("reset", cancel);
}

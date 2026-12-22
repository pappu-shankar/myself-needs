"use client";

import { useState } from "react";
import { rotateRecoveryKeyAction } from "@/modules/core/auth/account-actions";
import type { ActionState } from "@/modules/core/action/types";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { PassphraseInput } from "@/components/ui/passphrase-input";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: ActionState<string> = {};

export function RotateRecoveryKeyForm() {
  const [state, formAction, isPending] = useSafeActionState(rotateRecoveryKeyAction, initialState);
  const [copied, setCopied] = useState(false);

  if (state.ok && state.data) {
    const recoveryKey = state.data;
    return (
      <div className="flex flex-col gap-4" role="status">
        <p className="text-sm">
          Your new recovery key is below. Save it in a password manager now — it won&apos;t be shown
          again, and the previous key no longer works. Older backups of your vault still open with
          the key they were made with.
        </p>
        <div className="rounded-lg border bg-muted p-3 text-center font-mono text-sm tracking-wide select-all">
          {recoveryKey}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(recoveryKey);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy to clipboard"}
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormField
        label="Current password"
        htmlFor="rotatePassword"
        error={state.fieldErrors?.password?.[0]}
      >
        <PassphraseInput name="password" autoComplete="current-password" required />
      </FormField>
      {state.error && !state.fieldErrors && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending} className="self-start">
        {isPending ? "Generating…" : "Generate new recovery key"}
      </Button>
    </form>
  );
}

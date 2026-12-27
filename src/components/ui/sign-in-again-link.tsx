"use client";

import { signInAgainHref } from "@/lib/signed-out";

/** "Sign in again" in a new tab, so this page keeps what was typed and the save can be retried. */
export function SignInAgainLink() {
  return (
    <a
      href={signInAgainHref()}
      target="_blank"
      rel="noopener"
      className="font-medium underline underline-offset-4"
    >
      Sign in again
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

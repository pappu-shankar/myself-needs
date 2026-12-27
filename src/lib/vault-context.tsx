"use client";

import { createContext, useContext } from "react";

/**
 * The vault the current page was rendered for (`vaultKey(scope.vault)`), set
 * by the protected layout. Form submissions carry it so the server can refuse
 * a save that would land in a different vault than the one on screen.
 */
const VaultContext = createContext<string | null>(null);

export function VaultProvider({ value, children }: { value: string; children: React.ReactNode }) {
  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

/** Null outside the protected layout (sign-in, invite pages): nothing is stamped. */
export function useVaultKey(): string | null {
  return useContext(VaultContext);
}

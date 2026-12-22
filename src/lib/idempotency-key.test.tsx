import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { IDEMPOTENCY_FIELD, VAULT_FIELD } from "@/modules/core/action/types";
import { useIdempotencyKey } from "./idempotency-key";
import { VaultProvider } from "./vault-context";

describe("useIdempotencyKey stamp", () => {
  it("adds the vault the page was opened in", () => {
    const { result } = renderHook(() => useIdempotencyKey(), {
      wrapper: ({ children }) => <VaultProvider value="space:abc">{children}</VaultProvider>,
    });
    const data = new FormData();
    result.current.stamp(data);
    expect(data.get(VAULT_FIELD)).toBe("space:abc");
    expect(data.get(IDEMPOTENCY_FIELD)).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("adds no vault outside the protected layout", () => {
    const { result } = renderHook(() => useIdempotencyKey());
    const data = new FormData();
    result.current.stamp(data);
    expect(data.get(VAULT_FIELD)).toBeNull();
  });
});

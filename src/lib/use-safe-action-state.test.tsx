import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";
import { FormNotice } from "@/components/ui/alert";
import { IDEMPOTENCY_FIELD, SIGNED_OUT_MESSAGE } from "@/modules/core/action/types";
import { useSafeActionState } from "./use-safe-action-state";

type State = { ok?: boolean; error?: string; kind?: "signedOut" };

function Form({ action }: { action: (state: State, data: FormData) => Promise<State> }) {
  const [state, formAction] = useSafeActionState(action, {});
  return (
    <form action={formAction}>
      <input aria-label="Name" name="name" defaultValue="" />
      <button type="submit">Save</button>
      <FormNotice error={state.error} />
      {state.ok && <p>Saved</p>}
    </form>
  );
}

function submit(value: string) {
  const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
  fireEvent.change(input, { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  return input;
}

describe("useSafeActionState", () => {
  it("says the app was unreachable and keeps what was typed", async () => {
    render(<Form action={() => Promise.reject(new TypeError("Failed to fetch"))} />);
    const input = submit("Run a 10k");
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't reach the app");
    expect(input.value).toBe("Run a 10k");
  });

  it("leaves the normal reset alone after a save that reached the app", async () => {
    render(<Form action={async () => ({ ok: true })} />);
    const input = submit("Run a 10k");
    await screen.findByText("Saved");
    expect(input.value).toBe("");
  });

  it("after a lost session, keeps what was typed and offers a sign-in in a new tab", async () => {
    window.history.replaceState(null, "", "/plans?tab=open");
    render(
      <NoticesProvider>
        <Form action={async () => ({ error: SIGNED_OUT_MESSAGE, kind: "signedOut" })} />
      </NoticesProvider>,
    );
    const input = submit("Run a 10k");
    const inline = await screen.findByRole("link", { name: /sign in again/i });
    const expected = "/login?next=%2Fplans%3Ftab%3Dopen";
    expect(inline).toHaveAttribute("href", expected);
    expect(inline).toHaveAttribute("target", "_blank");
    // The notice outside the form offers the same, and stays until dismissed.
    const notice = await screen.findByRole("link", { name: /^sign in\s*\(opens/i });
    expect(notice).toHaveAttribute("href", expected);
    expect(input.value).toBe("Run a 10k");
    window.history.replaceState(null, "", "/");
  });

  it("sends one key per opened form: the same on a retry, a new one after a save", async () => {
    const keys: (string | null)[] = [];
    const results: State[] = [{ error: "Couldn't reach" }, { ok: true }, { ok: true }];
    render(
      <Form
        action={async (_state, data) => {
          keys.push(data.get(IDEMPOTENCY_FIELD) as string | null);
          return results[keys.length - 1];
        }}
      />,
    );
    submit("a");
    await screen.findByRole("alert");
    submit("a");
    await screen.findByText("Saved");
    submit("b");
    await vi.waitFor(() => expect(keys).toHaveLength(3));

    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});

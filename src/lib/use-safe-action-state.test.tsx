import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useSafeActionState } from "./use-safe-action-state";

type State = { ok?: boolean; error?: string };

function Form({ action }: { action: (state: State, data: FormData) => Promise<State> }) {
  const [state, formAction] = useSafeActionState(action, {});
  return (
    <form action={formAction}>
      <input aria-label="Name" name="name" defaultValue="" />
      <button type="submit">Save</button>
      {state.error && <p role="alert">{state.error}</p>}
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
});

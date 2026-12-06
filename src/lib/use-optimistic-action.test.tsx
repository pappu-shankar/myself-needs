import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";
import { useOptimisticAction } from "./use-optimistic-action";

function Counter({ run }: { run: (n: number) => Promise<{ error?: string }> }) {
  const { state, perform } = useOptimisticAction(0, (count, step: number) => count + step, run);
  return (
    <button type="button" onClick={() => perform(1)}>
      count {state}
    </button>
  );
}

describe("useOptimisticAction", () => {
  it("shows the change before the server answers", async () => {
    let finish!: (value: { error?: string }) => void;
    const run = () => new Promise<{ error?: string }>((resolve) => (finish = resolve));
    render(
      <NoticesProvider>
        <Counter run={run} />
      </NoticesProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /count/ }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /count/ }).textContent).toBe("count 1"),
    );
    finish({});
  });

  it("puts the old value back and says why when the server refuses", async () => {
    render(
      <NoticesProvider>
        <Counter run={async () => ({ error: "That dose was already logged." })} />
      </NoticesProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /count/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("already logged");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /count/ }).textContent).toBe("count 0"),
    );
  });
});

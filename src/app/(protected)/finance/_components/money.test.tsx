import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { ProvenanceBadge } from "./money";

describe("ProvenanceBadge", () => {
  it("is a focusable button with a name that includes the detail", () => {
    render(<ProvenanceBadge source="import" method="statement_import" confidence="reported" />);
    const trigger = screen.getByRole("button", {
      name: "Imported: Statement import · As entered",
    });
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger.tabIndex).toBe(0);
    expect(trigger.className).toContain("focus-visible:ring-[3px]");
  });

  it("opens its tooltip when keyboard focus reaches it", async () => {
    render(
      <p>
        <a href="#before">Before</a>
        <ProvenanceBadge source="import" method="statement_import" confidence="estimated" />
      </p>,
    );
    expect(screen.queryByText("Statement import · Estimated")).toBeNull();

    const trigger = screen.getByRole("button", { name: /^Imported:/ });
    await act(async () => {
      screen.getByRole("link", { name: "Before" }).focus();
      trigger.focus();
    });

    expect(document.activeElement).toBe(trigger);
    expect(await screen.findByText("Statement import · Estimated")).toBeTruthy();
  });

  it("renders nothing for an ordinary typed-in figure", () => {
    const { container } = render(
      <ProvenanceBadge source="user" method="manual" confidence="reported" />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <main>
        <ProvenanceBadge source="market" method="api_quote" confidence="verified" />
      </main>,
    );
    expectNoAxeViolations(await axe(container));
  });
});

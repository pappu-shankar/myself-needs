import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { GainLoss } from "./gain-loss";

describe("GainLoss", () => {
  it("shows a plus sign and says up for a gain, a minus and down for a loss", () => {
    const { container } = render(
      <p>
        <GainLoss value={5}>₹5</GainLoss> <GainLoss value={-3}>₹3</GainLoss>{" "}
        <GainLoss value={0}>₹0</GainLoss>
      </p>,
    );
    expect(container.textContent).toContain("+");
    expect(container.textContent).toContain("−");
    expect(screen.getByText("Up")).toBeTruthy();
    expect(screen.getByText("Down")).toBeTruthy();
    const [gain, loss, flat] = [...container.querySelectorAll("[data-direction]")];
    expect(gain.className).toContain("text-gain");
    expect(loss.className).toContain("text-loss");
    expect(flat.className).toContain("text-muted-foreground");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <main>
        <GainLoss value={1}>₹1</GainLoss>
      </main>,
    );
    expectNoAxeViolations(await axe(container));
  });
});

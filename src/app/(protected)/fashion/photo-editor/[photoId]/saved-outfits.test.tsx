import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const deleteOutfit = vi.fn();
vi.mock("@/modules/fashion/actions/outfits", () => ({
  deleteOutfitAction: (previous: unknown, formData: FormData) => deleteOutfit(previous, formData),
}));

import { SavedOutfits } from "./saved-outfits";

const outfits = [
  {
    id: 4,
    photoId: 1,
    name: "Navy and tan",
    shirtColorHex: "#1f2a44",
    pantsColorHex: "#d2b48c",
    shirtContrastScore: "pops" as const,
    pantsContrastScore: null,
    note: null,
    createdAt: "2026-12-01 10:00:00",
  },
];

describe("saved outfits", () => {
  beforeEach(() => deleteOutfit.mockReset());

  it("renders nothing when no outfit is saved", () => {
    const { container } = render(<SavedOutfits outfits={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("lists a saved outfit with its colours", () => {
    render(<SavedOutfits outfits={outfits} />);
    expect(screen.getAllByText("Navy and tan").length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: "Shirt #1f2a44" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Pants #d2b48c" })).toBeTruthy();
  });

  it("deletes the outfit only after confirmation", async () => {
    deleteOutfit.mockResolvedValue({});
    render(<SavedOutfits outfits={outfits} />);

    fireEvent.click(screen.getByRole("button", { name: /^Delete/ }));
    expect(deleteOutfit).not.toHaveBeenCalled();

    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(dialog.querySelector("button:last-of-type") as HTMLElement);
    await waitFor(() => expect(deleteOutfit).toHaveBeenCalledTimes(1));
    expect((deleteOutfit.mock.calls[0][1] as FormData).get("id")).toBe("4");
  });
});

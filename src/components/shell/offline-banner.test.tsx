import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OfflineBanner } from "./offline-banner";

function setOnline(value: boolean) {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(value);
  act(() => {
    window.dispatchEvent(new Event(value ? "online" : "offline"));
  });
}

describe("OfflineBanner", () => {
  afterEach(() => vi.restoreAllMocks());

  it("says nothing while online and speaks up when the connection drops and returns", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    render(<OfflineBanner />);
    expect(screen.queryByText(/you are offline/i)).toBeNull();
    setOnline(false);
    expect(screen.getByText(/you are offline/i)).toBeTruthy();
    setOnline(true);
    expect(screen.queryByText(/you are offline/i)).toBeNull();
  });
});

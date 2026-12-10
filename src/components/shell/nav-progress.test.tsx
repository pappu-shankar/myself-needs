import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/dashboard";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(),
}));

import { NavProgress } from "./nav-progress";

describe("NavProgress", () => {
  beforeEach(() => {
    pathname = "/dashboard";
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  function setup(href: string) {
    const view = render(
      <>
        <NavProgress />
        <a href={href}>go</a>
      </>,
    );
    return { link: view.getByText("go"), view };
  }

  it("appears only after a link to another page has been waiting 150ms", () => {
    const { link, view } = setup("/finance");
    fireEvent.click(link);
    act(() => void vi.advanceTimersByTime(100));
    expect(view.container.querySelector(".fixed")).toBeNull();
    act(() => void vi.advanceTimersByTime(100));
    expect(view.container.querySelector(".fixed")).not.toBeNull();
  });

  it("never starts when the new page arrives before the 150ms are up", () => {
    const { link, view } = setup("/finance");
    fireEvent.click(link);
    act(() => void vi.advanceTimersByTime(50));
    pathname = "/finance";
    view.rerender(
      <>
        <NavProgress />
        <a href="/finance">go</a>
      </>,
    );
    act(() => void vi.advanceTimersByTime(500));
    expect(view.container.querySelector(".fixed")).toBeNull();
  });

  it("ignores a link to the page already open and to another site", () => {
    for (const href of [location.pathname, "https://example.com/x"]) {
      const { link, view } = setup(href);
      fireEvent.click(link);
      act(() => void vi.advanceTimersByTime(500));
      expect(view.container.querySelector(".fixed")).toBeNull();
      view.unmount();
    }
  });
});

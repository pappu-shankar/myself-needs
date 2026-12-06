import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { SpaceModule } from "@/modules/core/auth/spaces-store";
import { SearchPalette } from "./search-palette";
import { QuickCaptureProvider } from "./quick-capture/quick-capture-provider";

const router = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./search-action", () => ({ searchAction: vi.fn().mockResolvedValue([]) }));

const open = vi.fn();
vi.mock("./quick-capture/quick-capture-provider", async () => {
  const actual = await vi.importActual<Record<string, unknown>>(
    "./quick-capture/quick-capture-provider",
  );
  return {
    ...actual,
    useQuickCapture: () => (mockTabs ? { open, tabs: mockTabs } : null),
  };
});
let mockTabs: string[] | null = null;

function renderPalette(modules: readonly SpaceModule[] | null = null) {
  const onOpenChange = vi.fn();
  render(
    <QuickCaptureProvider canWrite enabledModules={modules}>
      <SearchPalette open onOpenChange={onOpenChange} enabledModules={modules} />
    </QuickCaptureProvider>,
  );
  return onOpenChange;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  mockTabs = ["expense", "metric", "checkin", "goal"];
});

describe("search palette quick add", () => {
  it("lists the four commands above the pages", async () => {
    renderPalette();
    const labels = (await screen.findAllByRole("option")).map((o) => o.textContent);
    expect(labels.slice(0, 4)).toEqual(["Add expense", "Log weight", "Check in", "Update goal"]);
    expect(screen.getByText("Quick add")).toBeTruthy();
    expect(labels.length).toBeGreaterThan(4);
  });

  it("opens the panel on the chosen tab and keeps pages working", async () => {
    const onOpenChange = renderPalette();
    await act(async () => {
      fireEvent.click(await screen.findByText("Log weight"));
      await new Promise((r) => setTimeout(r, 5));
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(open).toHaveBeenCalledWith("metric");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("still goes to a page", async () => {
    renderPalette();
    await act(async () => {
      fireEvent.click(await screen.findByText("Dashboard"));
    });
    expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\//));
    expect(open).not.toHaveBeenCalled();
  });

  it("omits commands when quick add is unavailable", async () => {
    mockTabs = null;
    renderPalette();
    await screen.findAllByRole("option");
    expect(screen.queryByText("Add expense")).toBeNull();
    expect(screen.queryByText("Quick add")).toBeNull();
  });
});

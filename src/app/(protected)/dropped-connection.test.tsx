import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";

/** F-22: space, account and admin buttons keep the page when the connection drops. */

const offline = () => Promise.reject(new TypeError("Failed to fetch"));
const actions = vi.hoisted(() => ({
  switchVaultAction: vi.fn(),
  signOutAction: vi.fn(),
  signOutEverywhereAction: vi.fn(),
  setUserStatusAction: vi.fn(),
  setUserRoleAction: vi.fn(),
  deleteUserAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/plans",
}));
vi.mock("@/modules/core/spaces/actions", () => actions);
vi.mock("@/modules/core/auth/actions", () => actions);
vi.mock("@/modules/core/auth/admin-actions", () => actions);

const { OpenSpaceButton } = await import("./spaces/open-space-button");
const { AccountMenu } = await import("./sidebar-account-menu");
const { UserActions } = await import("./admin/users/user-actions");

beforeEach(() => {
  for (const action of Object.values(actions)) action.mockReset().mockImplementation(offline);
});

async function expectUnreachable() {
  const alerts = await screen.findAllByRole("alert");
  expect(alerts.map((a) => a.textContent).join(" ")).toContain("Couldn't reach the app");
}

describe("buttons after a dropped connection", () => {
  it("open a space", async () => {
    render(<OpenSpaceButton spaceId="s1" name="Household" active={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Open Household" }));
    await expectUnreachable();
  });

  it("sign out", async () => {
    render(
      <NoticesProvider>
        <AccountMenu
          user={{ id: "u1", username: "asha", displayName: null, color: null, hasAvatar: false }}
          isAdmin={false}
        />
      </NoticesProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /account menu for/i }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    await expectUnreachable();
  });

  it("disable a user", async () => {
    // `role` here is the account's, not an ARIA role.
    const account = { userId: "u1", username: "asha", role: "member", status: "active" } as const;
    render(<UserActions {...account} isSelf={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Actions for asha" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Disable" }));
    await expectUnreachable();
  });
});

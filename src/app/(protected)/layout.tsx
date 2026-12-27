import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getMyProfile, listMyAlerts, listMySpaces } from "@/modules/core/auth/queries";
import { requireUser } from "@/modules/core/session/guard";
import { SidebarNav } from "./sidebar-nav";
import { Breadcrumbs } from "./breadcrumbs";
import { NavProgress } from "@/components/shell/nav-progress";
import { OfflineBanner } from "@/components/shell/offline-banner";
import { RouteFocus } from "@/components/shell/route-focus";
import { NoticesProvider } from "@/components/shell/notices";
import { QuickCaptureProvider } from "./quick-capture/quick-capture-provider";
import { VaultProvider } from "@/lib/vault-context";
import { vaultKey } from "@/modules/core/db/vault-types";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const scope = await requireUser();
  const profile = getMyProfile(scope);
  if (!profile) redirect("/login");

  const spaces = listMySpaces(scope);
  const activeSpace = spaces.find((s) => s.active) ?? null;
  const alertCount = listMyAlerts(scope.userId).length;

  return (
    <VaultProvider value={vaultKey(scope.vault)}>
      <NoticesProvider>
        <QuickCaptureProvider
          // A space's viewers can read but not write, so they get no quick add.
          canWrite={scope.spaceRole !== "viewer"}
          enabledModules={activeSpace ? activeSpace.modules : null}
        >
          <div className="flex min-h-svh flex-col md:flex-row">
            <a
              href="#main"
              className="sr-only z-toast rounded-md bg-background px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              Skip to content
            </a>
            <RouteFocus />
            <SidebarNav
              user={{
                id: profile.id,
                username: profile.username,
                displayName: profile.displayName,
                color: profile.color,
                hasAvatar: profile.hasAvatar,
                avatarVersion: profile.avatarVersion,
              }}
              isAdmin={profile.role === "admin"}
              spaces={spaces.map((s) => ({
                id: s.id,
                name: s.name,
                role: s.role,
                modules: s.modules,
                active: s.active,
              }))}
              enabledModules={activeSpace ? activeSpace.modules : null}
              alertCount={alertCount}
            />
            <Suspense fallback={null}>
              <NavProgress />
            </Suspense>
            <main
              id="main"
              tabIndex={-1}
              // The bottom padding clears the phone tab bar and its safe area.
              className="min-w-0 flex-1 overflow-x-auto p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none md:p-6 lg:p-8"
            >
              <div className="mx-auto w-full max-w-page">
                <OfflineBanner />
                <Breadcrumbs />
                {children}
              </div>
            </main>
          </div>
        </QuickCaptureProvider>
      </NoticesProvider>
    </VaultProvider>
  );
}

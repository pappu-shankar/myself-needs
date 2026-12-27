import { listMyAlerts } from "@/modules/core/auth/queries";
import { requireUser } from "@/modules/core/session/guard";
import { SettingsPage } from "@/components/patterns/page-templates";
import { SettingsTabs } from "./settings-tabs";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const scope = await requireUser();
  const alertCount = listMyAlerts(scope.userId).length;
  return (
    <SettingsPage wide title="Settings" description="Your profile, sign-in and devices.">
      <SettingsTabs alertCount={alertCount} />
      {children}
    </SettingsPage>
  );
}

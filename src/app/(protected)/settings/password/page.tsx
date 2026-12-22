import type { Metadata } from "next";
import { listMyAuditEvents } from "@/modules/core/auth/queries";
import { getConfig } from "@/modules/core/env/config";
import { requireUser } from "@/modules/core/session/guard";
import { Columns } from "@/components/patterns/page-templates";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FactsCard, TipCard } from "@/components/ui/side-cards";
import { formatWhen } from "../format-when";
import { ChangePasswordForm } from "./change-password-form";
import { RotateRecoveryKeyForm } from "./rotate-recovery-key-form";

export const metadata: Metadata = {
  title: "Password & recovery — Settings — Personal Life OS",
};

export default async function PasswordSettingsPage() {
  const scope = await requireUser();
  const { idleLockMinutes, sessionMaxHours } = getConfig();
  // The security log is trimmed by age and size, so an older change can't be dated.
  const events = listMyAuditEvents(scope.userId, { limit: 5000 });
  const latest = (...names: string[]) => {
    const found = events.find((e) => names.includes(e.event));
    return found ? formatWhen(found.at) : "None on record";
  };

  return (
    <Columns
      aside={
        <>
          <FactsCard
            title="Sign-in security"
            rows={[
              { label: "Password changed", value: latest("password.changed", "recovery.used") },
              { label: "Recovery key replaced", value: latest("recovery.rotated") },
              { label: "Signed out when idle", value: `${idleLockMinutes} minutes` },
              { label: "Longest session", value: `${sessionMaxHours} hours` },
            ]}
          />
          <TipCard title="Automatic sign-out">
            Restarting the server signs everyone out. The server admin sets the times with
            APP_IDLE_LOCK_MINUTES and APP_SESSION_MAX_HOURS.
          </TipCard>
        </>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>
            Your password encrypts your data, so nobody — not even an admin — can reset it for you.
            Changing it signs out your other devices. Your recovery key stays the same.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recovery key</CardTitle>
          <CardDescription>
            The only way back in if you forget your password. Generate a new one if the old one was
            lost or seen by someone else — the old key stops working immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RotateRecoveryKeyForm />
        </CardContent>
      </Card>
    </Columns>
  );
}

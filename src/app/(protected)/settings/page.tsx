import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMyProfile, listMySpaces } from "@/modules/core/auth/queries";
import { requireUser } from "@/modules/core/session/guard";
import { Columns } from "@/components/patterns/page-templates";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FactsCard, TipCard } from "@/components/ui/side-cards";
import { AvatarUploader } from "./avatar-uploader";
import { formatWhen } from "./format-when";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "Profile — Settings — Personal Life OS",
};

export default async function ProfileSettingsPage() {
  const scope = await requireUser();
  const profile = getMyProfile(scope);
  if (!profile) redirect("/login");

  const spaces = listMySpaces(scope).length;

  return (
    <Columns
      aside={
        <>
          <FactsCard
            title="Account"
            rows={[
              { label: "Username", value: profile.username },
              {
                label: "Role",
                value: (
                  <Badge variant={profile.role === "admin" ? "default" : "secondary"}>
                    {profile.role === "admin" ? "Admin" : "Member"}
                  </Badge>
                ),
              },
              { label: "Member since", value: formatWhen(profile.createdAt) },
              ...(profile.lastLoginAt
                ? [{ label: "Last sign-in", value: formatWhen(profile.lastLoginAt) }]
                : []),
              { label: "Shared spaces", value: spaces },
            ]}
            href="/spaces"
            link="Spaces"
          />
          <TipCard title="Your username">
            Usernames can&apos;t be changed. Your display name can, and it is what people in shared
            spaces see.
          </TipCard>
        </>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Light, dark, or the same as this device.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeToggle />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Picture</CardTitle>
          <CardDescription>A WebP or JPEG up to 256 × 256 and 200 KB.</CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUploader
            user={{
              id: profile.id,
              username: profile.username,
              displayName: profile.displayName,
              color: profile.color,
              hasAvatar: profile.hasAvatar,
              avatarVersion: profile.avatarVersion,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>How you appear in the app and in shared spaces.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm displayName={profile.displayName} color={profile.color} />
        </CardContent>
      </Card>
    </Columns>
  );
}

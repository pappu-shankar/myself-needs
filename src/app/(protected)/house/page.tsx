import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/modules/core/session/guard";
import { getHouseWorkspace } from "@/modules/house";
import { DetailPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { ProjectDialog } from "./house-dialogs";
import { HouseWorkspace } from "./house-workspace";

export const metadata: Metadata = {
  title: "House — Personal Life OS",
};

export default async function HousePage() {
  await requireUser();
  const workspace = getHouseWorkspace();

  return (
    <DetailPage
      title="House"
      description="Plan a house or renovation — parametric rooms and floors, rendered as a 3D model."
      actions={
        <Link href="/house/calculators" className={buttonVariants({ variant: "outline" })}>
          Calculators
        </Link>
      }
    >
      {workspace.projects.length === 0 ? (
        <NoRecords
          title="No projects yet"
          description="Add a house or renovation design to get started."
          action={<ProjectDialog triggerLabel="Add project" />}
        />
      ) : (
        <HouseWorkspace {...workspace} />
      )}
    </DetailPage>
  );
}

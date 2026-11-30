import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getHouseWorkspace } from "@/modules/house";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectDialog } from "./project-dialog";
import { HouseWorkspace } from "./house-workspace";

export const metadata: Metadata = {
  title: "House — Personal Life OS",
};

export default async function HousePage() {
  await requireUser();
  const workspace = getHouseWorkspace();

  return (
    <>
      <PageHeader
        title="House"
        description="Plan a house or renovation — parametric rooms and floors, rendered as a 3D model."
      />

      {workspace.projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Add a house or renovation design to get started."
          action={<ProjectDialog triggerLabel="Add project" />}
        />
      ) : (
        <HouseWorkspace {...workspace} />
      )}
    </>
  );
}

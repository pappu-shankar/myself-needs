import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getGarments } from "@/modules/fashion";
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { AddGarment } from "./garment-upload-form";
import { GarmentGrid } from "./garment-grid";

export const metadata: Metadata = {
  title: "Wardrobe — Personal Life OS",
};

export default async function WardrobePage() {
  await requireUser();
  const garments = getGarments();

  return (
    <ListPage
      title="Wardrobe"
      description="Upload photos of shirts and pants you own — pick from these when dressing your character."
      // The empty state offers the same button, so show it once.
      actions={garments.length > 0 ? <AddGarment /> : undefined}
    >
      {garments.length === 0 ? (
        <NoRecords
          title="No garments yet"
          description="Upload a shirt or pants photo to get started."
          action={<AddGarment />}
        />
      ) : (
        <GarmentGrid garments={garments} />
      )}
    </ListPage>
  );
}

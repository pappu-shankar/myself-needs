import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getGarments, getPhotos } from "@/modules/fashion";
import { DetailPage } from "@/components/patterns/page-templates";
import { NextCard } from "@/components/ui/side-cards";
import { NoRecords } from "@/components/patterns/list-empty";
import { AddGarment } from "./garment-upload-form";
import { GarmentGrid } from "./garment-grid";

export const metadata: Metadata = {
  title: "Wardrobe — Personal Life OS",
};

export default async function WardrobePage() {
  await requireUser();
  const garments = getGarments();
  // Every fashion photo is a full-body photo, so none means there is nothing to try outfits on.
  const hasPhoto = getPhotos().length > 0;

  return (
    <DetailPage
      title="Wardrobe"
      // The empty state offers the same button, so show it once.
      actions={garments.length > 0 ? <AddGarment /> : undefined}
      aside={
        hasPhoto ? undefined : (
          <NextCard
            items={[
              {
                title: "Add a full-body photo",
                detail: "Needed to try outfits on",
                href: "/fashion",
                action: "Upload",
              },
            ]}
          />
        )
      }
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
    </DetailPage>
  );
}

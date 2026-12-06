import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/modules/core/session/guard";
import { getPhotos } from "@/modules/fashion";
import { buttonVariants } from "@/components/ui/button";
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { UploadPhoto } from "./upload-form";
import { PhotoList } from "./photo-list";

export const metadata: Metadata = {
  title: "Fashion — Personal Life OS",
};

export default async function FashionPage() {
  await requireUser();
  const photos = getPhotos();

  return (
    <ListPage
      title="Fashion"
      description="Upload a photo to see your physique summary and dress your character from your wardrobe."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/fashion/wardrobe" className={buttonVariants({ variant: "outline" })}>
            Wardrobe
          </Link>
          <UploadPhoto />
        </div>
      }
    >
      {photos.length === 0 ? (
        <NoRecords
          title="No photos yet"
          description="Upload a full-body photo to get started."
          action={<UploadPhoto />}
        />
      ) : (
        <PhotoList photos={photos} />
      )}
    </ListPage>
  );
}

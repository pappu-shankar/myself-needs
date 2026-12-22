import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { notFound } from "next/navigation";
import { getOutfitsForPhoto, getPhoto } from "@/modules/fashion";
import { DetailPage } from "@/components/patterns/page-templates";
import { EditorWorkspace } from "./editor-workspace";
import { SavedOutfits } from "./saved-outfits";

export const metadata: Metadata = {
  title: "Live preview — Personal Life OS",
};

export default async function PhotoEditorPage({
  params,
}: {
  params: Promise<{ photoId: string }>;
}) {
  await requireUser();
  const { photoId } = await params;
  const id = Number(photoId);
  const photo = Number.isInteger(id) ? getPhoto(id) : null;
  if (!photo) notFound();

  return (
    <DetailPage title="Live preview">
      <EditorWorkspace photo={photo} />
      <SavedOutfits outfits={getOutfitsForPhoto(photo.id)} />
    </DetailPage>
  );
}

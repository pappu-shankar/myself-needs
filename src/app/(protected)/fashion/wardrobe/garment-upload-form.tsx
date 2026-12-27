"use client";

import { useRef, useState } from "react";
// Import directly from actions.ts, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { uploadGarmentAction } from "@/modules/fashion/actions/garments";
import { removeSolidBackground } from "@/modules/fashion/client/background-removal";
import { extractGarmentColor } from "@/modules/fashion/client/garment-color";
// lab-color.ts is pure math, safe to import directly in client code — see
// the note in recolor-canvas.ts.
import { labToHex } from "@/modules/fashion/contracts";
import { GARMENT_CATEGORIES, type GarmentCategory } from "@/modules/fashion/contracts";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { FormNotice } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { MAX_PHOTO_UPLOAD_BYTES, PHOTO_TOO_LARGE_MESSAGE } from "@/lib/upload-limits";
import { callAction } from "@/lib/call-action";
import { useIdempotencyKey } from "@/lib/idempotency-key";

const CATEGORY_LABELS: Record<GarmentCategory, string> = { shirt: "Shirt", pants: "Pants" };

export function GarmentUploadForm({ onSuccess }: { onSuccess?: () => void }) {
  const [category, setCategory] = useState<GarmentCategory>("shirt");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Picking the same photo again after a lost response mustn't add it twice.
  const idempotency = useIdempotencyKey();

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas not supported in this browser");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const cleaned = removeSolidBackground(imageData.data, canvas.width, canvas.height);
      const lab = extractGarmentColor(cleaned);
      const hex = labToHex(lab);

      // Write the background-removed pixels back before exporting, so the
      // stored file itself has the transparent background, not just this
      // in-memory analysis.
      ctx.putImageData(new ImageData(cleaned, canvas.width, canvas.height), 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Couldn't process this photo");
      // The cleaned PNG is what is sent; over the server's body limit it would
      // be refused before the action could say why.
      if (blob.size > MAX_PHOTO_UPLOAD_BYTES) throw new Error(PHOTO_TOO_LARGE_MESSAGE);

      const formData = new FormData();
      formData.set("photo", blob, file.name);
      formData.set("category", category);
      formData.set("representativeColorLabL", String(lab.l));
      formData.set("representativeColorLabA", String(lab.a));
      formData.set("representativeColorLabB", String(lab.b));
      formData.set("representativeColorHex", hex);
      idempotency.stamp(formData);

      const result = await callAction(() => uploadGarmentAction({}, formData));
      idempotency.settle(result);
      if (result.error) setError(result.error);
      else onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't process this photo");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <FormField label="Category" htmlFor="garmentCategory">
        <NativeSelect
          value={category}
          onChange={(e) => setCategory(e.target.value as GarmentCategory)}
          disabled={isUploading}
        >
          {GARMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormField
        label="Photo"
        htmlFor="garmentPhoto"
        hint="A plain background (bed, wall, table) works best — it's removed automatically"
      >
        <Input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={isUploading}
        />
      </FormField>

      {isUploading && <p className="text-sm text-muted-foreground">Processing…</p>}
      <FormNotice error={error} />
    </div>
  );
}

export function AddGarment() {
  return (
    <AddRecordDialog
      label="Add garment"
      title="Add garment"
      description="Upload a shirt or pants photo. The background is removed automatically."
    >
      {(close) => <GarmentUploadForm onSuccess={close} />}
    </AddRecordDialog>
  );
}

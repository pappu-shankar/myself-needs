"use client";

import { useState } from "react";
import { useActionSuccess } from "@/lib/use-action-success";
// Import directly from actions.ts, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { uploadPhotoAction, type UploadPhotoState } from "@/modules/fashion/actions/photos";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useSafeActionState } from "@/lib/use-safe-action-state";
import { MAX_PHOTO_UPLOAD_BYTES, PHOTO_TOO_LARGE_MESSAGE } from "@/lib/upload-limits";

const initialState: UploadPhotoState = {};

function UploadForm({ onSuccess }: { onSuccess?: () => void }) {
  const [state, formAction, isPending] = useSafeActionState(uploadPhotoAction, initialState);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  // Checked here: a file over the server's body limit never reaches the action.
  const [tooLarge, setTooLarge] = useState(false);
  useActionSuccess(state, () => onSuccess?.());

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setTooLarge(Boolean(file && file.size > MAX_PHOTO_UPLOAD_BYTES));
    if (!file || file.size > MAX_PHOTO_UPLOAD_BYTES) {
      setDimensions(null);
      return;
    }
    const bitmap = await createImageBitmap(file);
    setDimensions({ width: bitmap.width, height: bitmap.height });
    bitmap.close();
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormField
        label="Photo"
        htmlFor="photo"
        required
        hint="A full-body, front-facing photo works best"
      >
        <Input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          required
        />
      </FormField>
      <input type="hidden" name="widthPx" value={dimensions?.width ?? ""} />
      <input type="hidden" name="heightPx" value={dimensions?.height ?? ""} />
      <FormNotice error={tooLarge ? PHOTO_TOO_LARGE_MESSAGE : state.error} />
      <Button type="submit" loading={isPending} disabled={!dimensions} className="self-end">
        Upload photo
      </Button>
    </form>
  );
}

export function UploadPhoto() {
  return (
    <AddRecordDialog
      label="Upload photo"
      title="Upload photo"
      description="A full-body, front-facing photo works best."
    >
      {(close) => <UploadForm onSuccess={close} />}
    </AddRecordDialog>
  );
}

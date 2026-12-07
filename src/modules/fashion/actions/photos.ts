"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import type { PhotoMimeType } from "../contracts";
import { createPhoto, updateSkinTone } from "../service/photos";
import { skinToneSchema, uploadPhotoSchema } from "../validation/photos";

/** `data.photoId` is set on success — lets the client navigate straight to the
 * new photo's editor. */
export type UploadPhotoState = ActionState<{ photoId: number }>;

export const uploadPhotoAction = defineFormAction(
  uploadPhotoSchema,
  async ({ photo, widthPx, heightPx }) => {
    const created = createPhoto({
      bytes: Buffer.from(await photo.arrayBuffer()),
      originalName: photo.name || null,
      mimeType: photo.type as PhotoMimeType,
      widthPx,
      heightPx,
    });
    return { photoId: created.id };
  },
);

export type UpdateSkinToneState = ActionState;

/** Separate from uploadPhotoAction because skin-tone sampling only happens
 * after client-side pose/segmentation finishes running (async, post-
 * upload) — the photo row is created first so the upload flow doesn't
 * block on ML inference, then this action patches the sampled tone onto it. */
export const updateSkinToneAction = defineFormAction(skinToneSchema, (input) => {
  updateSkinTone(input.photoId, { l: input.labL, a: input.labA, b: input.labB });
});

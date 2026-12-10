"use server";

import { defineAction } from "@/modules/core/action/define-action";
import {
  addProgressPhoto,
  deleteProgressPhoto,
  updateProgressPhotoNote,
} from "../../service/gym/progress-photos";
import {
  addProgressPhotoSchema,
  updateProgressPhotoNoteSchema,
  deleteProgressPhotoSchema,
} from "../../validation/gym/progress-photos";

/**
 * The capture component sends the already-downscaled image as base64 (JSON
 * Server Action), with the pose landmarks it found. Decoded size is checked
 * again in the service.
 */
export const addProgressPhotoAction = defineAction(
  addProgressPhotoSchema,
  ({ imageBase64, ...input }) => {
    const photo = addProgressPhoto({ ...input, image: Buffer.from(imageBase64, "base64") });
    return { id: photo.id };
  },
  { name: "health:add-progress-photo" },
);

export const updateProgressPhotoNoteAction = defineAction(
  updateProgressPhotoNoteSchema,
  ({ id, note }) => {
    updateProgressPhotoNote(id, note);
  },
  { name: "health:update-progress-photo-note" },
);

export const deleteProgressPhotoAction = defineAction(
  deleteProgressPhotoSchema,
  ({ id }) => {
    deleteProgressPhoto(id);
  },
  { name: "health:delete-progress-photo" },
);

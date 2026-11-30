import {
  deleteOutfitRow,
  getOutfitByIdRow,
  insertOutfit,
  listOutfitsForPhoto,
  type NewOutfit,
} from "../db/queries/outfits";
import { getPhotoByIdRow } from "../db/queries/photos";
import { scoreContrast } from "./lab-color";
import { DomainError } from "@/modules/core/errors";

export function getOutfitsForPhoto(photoId: number) {
  return listOutfitsForPhoto(photoId);
}

export function getOutfit(id: number) {
  return getOutfitByIdRow(id) ?? null;
}

export function createOutfit(entry: NewOutfit) {
  return insertOutfit(entry);
}

export interface SaveOutfitInput {
  photoId: number;
  name: string;
  shirtColorHex: string;
  pantsColorHex: string;
  note: string | null;
}

/**
 * Contrast is recomputed here from the photo's cached skin tone rather than
 * trusted from the client's live preview, so a saved score can't drift from —
 * or be spoofed relative to — what's actually stored.
 */
export function saveOutfit(input: SaveOutfitInput) {
  const photo = getPhotoByIdRow(input.photoId);
  if (!photo) throw new DomainError("Photo not found", "not_found");

  const skinTone =
    photo.skinToneLabL !== null && photo.skinToneLabA !== null && photo.skinToneLabB !== null
      ? { l: photo.skinToneLabL, a: photo.skinToneLabA, b: photo.skinToneLabB }
      : null;

  return createOutfit({
    ...input,
    shirtContrastScore: skinTone ? scoreContrast(input.shirtColorHex, skinTone) : null,
    pantsContrastScore: skinTone ? scoreContrast(input.pantsColorHex, skinTone) : null,
  });
}

export function deleteOutfit(id: number) {
  if (!getOutfitByIdRow(id)) throw new DomainError("The outfit no longer exists.");
  deleteOutfitRow(id);
}

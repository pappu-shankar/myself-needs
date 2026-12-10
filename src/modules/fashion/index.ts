import "server-only";
/** Public surface — the only thing other modules/app routes may import from `fashion`. */
export { getPhotos, getPhoto, getPhotoFileBytes } from "./service/photos";
export { getOutfitsForPhoto, getOutfit } from "./service/outfits";
export { getGarments, getGarment, getGarmentFileBytes } from "./service/garments";
export { searchFashion } from "./service/search";
export { getPhysiqueForPhoto } from "./service/physiques";
export { uploadPhotoAction, type UploadPhotoState } from "./actions/photos";
export { updateSkinToneAction, type UpdateSkinToneState } from "./actions/photos";
export {
  saveOutfitAction,
  type SaveOutfitState,
  deleteOutfitAction,
  type DeleteOutfitState,
} from "./actions/outfits";
export {
  uploadGarmentAction,
  type UploadGarmentState,
  deleteGarmentAction,
  type DeleteGarmentState,
} from "./actions/garments";
export { savePhysiqueAction, type SavePhysiqueState } from "./actions/physiques";
export {
  PHOTO_MIME_TYPES,
  GARMENT_CATEGORIES,
  CONTRAST_VERDICTS,
  GENERATION_JOB_STATUSES,
  REFERENCE_SHEET_IMAGE_KINDS,
} from "./contracts";
export type {
  PhotoMimeType,
  GarmentCategory,
  ContrastVerdict,
  GenerationJobStatus,
  ReferenceSheetImageKind,
} from "./contracts";

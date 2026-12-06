import { or } from "drizzle-orm";
import { getDb } from "@/modules/core/db/client";
import { containsText, SEARCH_RESULT_LIMIT } from "@/lib/search-like";
import { garments } from "../schema/garments";
import { photos } from "../schema/photos";
import { outfits } from "../schema/outfits";

export function searchGarments(query: string) {
  return getDb()
    .select({ id: garments.id, category: garments.category, originalName: garments.originalName })
    .from(garments)
    .where(or(containsText(garments.originalName, query), containsText(garments.category, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchPhotos(query: string) {
  return getDb()
    .select({ id: photos.id, originalName: photos.originalName })
    .from(photos)
    .where(containsText(photos.originalName, query))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

export function searchOutfits(query: string) {
  return getDb()
    .select({ id: outfits.id, photoId: outfits.photoId, name: outfits.name, note: outfits.note })
    .from(outfits)
    .where(or(containsText(outfits.name, query), containsText(outfits.note, query)))
    .limit(SEARCH_RESULT_LIMIT)
    .all();
}

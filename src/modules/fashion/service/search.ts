import type { SearchResult } from "@/types/search";
import { searchGarments, searchOutfits, searchPhotos } from "../db/queries/search";

export function searchFashion(query: string): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const garments: SearchResult[] = searchGarments(trimmed).map((g) => ({
    type: "garment",
    id: g.id,
    label: g.originalName ?? (g.category === "shirt" ? "Shirt" : "Pants"),
    subtitle: g.category,
    href: "/fashion/wardrobe",
  }));

  const photos: SearchResult[] = searchPhotos(trimmed).map((p) => ({
    type: "fashion_photo",
    id: p.id,
    label: p.originalName ?? "",
    subtitle: "Photo",
    href: `/fashion/photo-editor/${p.id}`,
  }));

  // Outfits are shown on, and edited from, the photo they were saved against.
  const outfits: SearchResult[] = searchOutfits(trimmed).map((o) => ({
    type: "outfit",
    id: o.id,
    label: o.name,
    subtitle: o.note ?? "Outfit",
    href: `/fashion/photo-editor/${o.photoId}`,
  }));

  return [...garments, ...photos, ...outfits];
}

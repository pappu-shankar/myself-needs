"use client";

import { useState } from "react";
import { deleteOutfitAction } from "@/modules/fashion/actions/outfits";
import type { getOutfitsForPhoto } from "@/modules/fashion";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { runRecordAction } from "@/components/patterns/record-actions";
import { ContrastBadge } from "./contrast-badge";

type Outfit = ReturnType<typeof getOutfitsForPhoto>[number];

function Swatch({ label, hex }: { label: string; hex: string }) {
  return (
    <span
      role="img"
      aria-label={`${label} ${hex}`}
      className="inline-block size-5 rounded-full border border-border"
      style={{ backgroundColor: hex }}
    />
  );
}

export function SavedOutfits({ outfits }: { outfits: Outfit[] }) {
  const [confirming, setConfirming] = useState<Outfit | null>(null);

  if (outfits.length === 0) return null;

  return (
    <section aria-labelledby="saved-outfits" className="flex flex-col gap-3">
      <h2 id="saved-outfits" className="text-lg font-medium">
        Saved outfits
      </h2>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {outfits.map((outfit) => (
          <li key={outfit.id} className="flex flex-wrap items-center gap-3 p-3">
            <span className="flex items-center gap-1.5">
              <Swatch label="Shirt" hex={outfit.shirtColorHex} />
              <Swatch label="Pants" hex={outfit.pantsColorHex} />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{outfit.name}</span>
            {outfit.shirtContrastScore && <ContrastBadge verdict={outfit.shirtContrastScore} />}
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(outfit)}>
              Delete<span className="sr-only"> {outfit.name}</span>
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => {
          if (!next) setConfirming(null);
        }}
        title="Delete outfit"
        description={`Permanently delete "${confirming?.name ?? ""}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() =>
          confirming ? runRecordAction(deleteOutfitAction, confirming.id) : undefined
        }
      />
    </section>
  );
}

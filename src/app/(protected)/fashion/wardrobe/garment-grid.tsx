"use client";

import { useState } from "react";
import { deleteGarmentAction } from "@/modules/fashion/actions/garments";
import type { getGarments } from "@/modules/fashion";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { runRecordAction } from "@/components/patterns/record-actions";

type Garment = ReturnType<typeof getGarments>[number];

const CATEGORY_LABELS: Record<Garment["category"], string> = { shirt: "Shirt", pants: "Pants" };

export function GarmentGrid({ garments }: { garments: Garment[] }) {
  const [confirming, setConfirming] = useState<Garment | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {garments.map((garment) => (
          <div key={garment.id} className="overflow-hidden rounded-lg border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element -- served from a
              runtime, session-gated Route Handler, not a static/optimizable asset */}
            <img
              src={`/api/fashion/garments/${garment.filename}`}
              alt={garment.originalName ?? garment.category}
              className="aspect-square w-full bg-muted object-contain p-2"
            />
            <div className="flex items-center justify-between gap-2 p-2">
              <span className="flex items-center gap-1.5 text-xs">
                <span
                  className="inline-block size-3 rounded-full border border-border"
                  style={{ backgroundColor: garment.representativeColorHex }}
                />
                {CATEGORY_LABELS[garment.category]}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirming(garment)}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => {
          if (!next) setConfirming(null);
        }}
        title="Delete garment"
        description="Permanently delete this garment? This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() =>
          confirming ? runRecordAction(deleteGarmentAction, confirming.id) : undefined
        }
      />
    </>
  );
}

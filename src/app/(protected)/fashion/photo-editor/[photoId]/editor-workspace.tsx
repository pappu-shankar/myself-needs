"use client";

import { useEffect, useRef, useState } from "react";
// Import directly from actions.ts, not the module's index.ts barrel — see
// docs/architecture/system-design.md.
import { saveOutfitAction, type SaveOutfitState } from "@/modules/fashion/actions/outfits";
import { updateSkinToneAction } from "@/modules/fashion/actions/photos";
import type { getPhoto } from "@/modules/fashion";
// lab-color.ts is pure math, safe to import directly in client code — see
// the note in recolor-canvas.ts.
import { scoreContrast, type ContrastVerdict, type LabColor } from "@/modules/fashion/contracts";
import {
  analyzePhoto,
  type PoseSegmentationResult,
} from "@/modules/fashion/client/pose-segmentation";
import {
  estimateSkinSampleRegion,
  sampleSkinToneLab,
} from "@/modules/fashion/client/skin-sampling";
import { createRecolorer, type Recolorer } from "@/modules/fashion/client/recolorer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormNotice } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { ContrastBadge } from "./contrast-badge";
import { useSafeActionState } from "@/lib/use-safe-action-state";
import { callAction } from "@/lib/call-action";

type Photo = NonNullable<ReturnType<typeof getPhoto>>;

const DEFAULT_SHIRT_HEX = "#3b5f8a";
const DEFAULT_PANTS_HEX = "#38414a";

const saveInitialState: SaveOutfitState = {};

type AnalysisStatus = "loading" | "ready" | "error";

export function EditorWorkspace({ photo }: { photo: Photo }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [shirtHex, setShirtHex] = useState(DEFAULT_SHIRT_HEX);
  const [pantsHex, setPantsHex] = useState(DEFAULT_PANTS_HEX);
  const [analysis, setAnalysis] = useState<PoseSegmentationResult | null>(null);
  const [status, setStatus] = useState<AnalysisStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [skinTone, setSkinTone] = useState<LabColor | null>(
    photo.skinToneLabL !== null && photo.skinToneLabA !== null && photo.skinToneLabB !== null
      ? { l: photo.skinToneLabL, a: photo.skinToneLabA, b: photo.skinToneLabB }
      : null,
  );

  const [saveState, saveFormAction, isSaving] = useSafeActionState(
    saveOutfitAction,
    saveInitialState,
  );

  // Guards against running analysis twice: the <img>'s onLoad only fires if
  // the image wasn't already loaded at mount time. A previously-cached
  // photo (revisiting the same editor) can finish loading before React
  // attaches the listener, so onLoad never fires at all — the mount effect
  // below covers that case by checking img.complete directly.
  const analysisStartedRef = useRef(false);
  const recolorerRef = useRef<Recolorer | null>(null);

  async function handleImageLoad() {
    if (analysisStartedRef.current) return;
    analysisStartedRef.current = true;

    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    // willReadFrequently: true here since this is the first (and thus
    // context-defining) getContext("2d") call for this canvas, and both
    // this component and recolor-canvas.ts call getImageData on it
    // repeatedly (skin sampling once, recoloring on every color change).
    const drawCtx = canvas.getContext("2d", { willReadFrequently: true });
    drawCtx?.drawImage(img, 0, 0);

    try {
      const result = await analyzePhoto(img);
      setAnalysis(result);

      if (skinTone === null) {
        const imageData = drawCtx?.getImageData(0, 0, canvas.width, canvas.height);
        if (imageData) {
          const region = estimateSkinSampleRegion(result.landmarks, result.width, result.height);
          const sampledLab = sampleSkinToneLab(imageData.data, result.width, result.height, region);
          setSkinTone(sampledLab);

          const formData = new FormData();
          formData.set("photoId", String(photo.id));
          formData.set("labL", String(sampledLab.l));
          formData.set("labA", String(sampledLab.a));
          formData.set("labB", String(sampledLab.b));
          void callAction(() => updateSkinToneAction({}, formData)).then((result) => {
            if (result.error) setErrorMessage(result.error);
          });
        }
      }

      setStatus("ready");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Couldn't analyze this photo");
      setStatus("error");
    }
  }

  // Covers the cached-image race described above handleImageLoad: if the
  // image already finished loading before this effect runs, kick off
  // analysis directly instead of waiting for an onLoad that will never fire.
  useEffect(() => {
    if (imgRef.current?.complete) {
      void handleImageLoad();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount; handleImageLoad is guarded by analysisStartedRef, not meant to re-run on every render
  }, []);

  // Re-recolors the canvas whenever a color changes. Safe to reapply
  // directly on top of the currently displayed (possibly already
  // recolored) pixels rather than redrawing from the original each time —
  // applyHueShift always replaces hue/saturation from the target color
  // while keeping whatever lightness is currently in the canvas, and
  // lightness is never touched by a previous recolor, so it stays correct
  // across repeated calls.
  useEffect(() => {
    if (status !== "ready" || !analysis || !canvasRef.current) return;
    recolorerRef.current ??= createRecolorer();
    recolorerRef.current.run({
      canvas: canvasRef.current,
      shirtMask: analysis.shirtMask,
      shirtHex,
      pantsMask: analysis.pantsMask,
      pantsHex,
    });
  }, [status, analysis, shirtHex, pantsHex]);

  // The worker lives as long as the editor does.
  useEffect(() => {
    return () => {
      recolorerRef.current?.dispose();
      recolorerRef.current = null;
    };
  }, []);

  const shirtContrast = skinTone ? scoreContrast(shirtHex, skinTone) : null;
  const pantsContrast = skinTone ? scoreContrast(pantsHex, skinTone) : null;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-2 lg:col-span-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- source for
            in-browser MediaPipe analysis + canvas draw, not a displayed asset */}
        <img
          ref={imgRef}
          src={`/api/fashion/photos/${photo.filename}`}
          alt=""
          onLoad={handleImageLoad}
          className="hidden"
        />
        <canvas ref={canvasRef} className="h-auto max-w-full rounded-lg border border-border" />
        {status === "loading" && <p className="text-sm text-muted-foreground">Analyzing photo…</p>}
        <FormNotice error={errorMessage} />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-4">
          <ColorControl
            id="shirtColor"
            label="Shirt color"
            value={shirtHex}
            onChange={setShirtHex}
            disabled={status !== "ready"}
            verdict={shirtContrast}
          />
          <ColorControl
            id="pantsColor"
            label="Pants color"
            value={pantsHex}
            onChange={setPantsHex}
            disabled={status !== "ready"}
            verdict={pantsContrast}
          />
        </div>

        <form action={saveFormAction} className="flex flex-col gap-4">
          <input type="hidden" name="photoId" value={photo.id} />
          <input type="hidden" name="shirtColorHex" value={shirtHex} />
          <input type="hidden" name="pantsColorHex" value={pantsHex} />

          <FormField label="Outfit name" htmlFor="outfitName" required>
            <Input type="text" name="name" required />
          </FormField>

          <FormNotice error={saveState.error} />
          <Button
            type="submit"
            loading={isSaving}
            disabled={status !== "ready"}
            className="w-full sm:w-auto sm:self-end"
          >
            Save outfit
          </Button>
        </form>
      </div>
    </div>
  );
}

function ColorControl({
  id,
  label,
  value,
  onChange,
  disabled,
  verdict,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
  disabled: boolean;
  verdict: ContrastVerdict | null;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="mt-1 flex items-center gap-3">
        <input
          type="color"
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="h-9 w-14 rounded-sm border border-input pointer-coarse:h-11 pointer-coarse:w-16"
        />
        {verdict && <ContrastBadge verdict={verdict} />}
      </div>
    </div>
  );
}

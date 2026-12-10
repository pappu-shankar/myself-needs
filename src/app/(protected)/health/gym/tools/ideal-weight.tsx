"use client";

import { useState } from "react";
import { idealWeights, type Sex, type WeightUnit } from "@/modules/health/contracts";
import { formatWeight } from "@/modules/health/contracts";
import { ResultTile, SexField, useHeightInput } from "./body-inputs";

export function IdealWeight({ unit }: { unit: WeightUnit }) {
  const [sex, setSex] = useState<Sex>("male");
  const { heightCm, fields } = useHeightInput("idealHeight");
  const w = idealWeights(sex, heightCm);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:max-w-md">
        <SexField id="idealSex" value={sex} onChange={setSex} />
        {fields}
      </div>
      {w ? (
        <div aria-live="polite" className="flex flex-col gap-3">
          <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ResultTile label="Devine" value={formatWeight(w.devine, unit)} />
            <ResultTile label="Robinson" value={formatWeight(w.robinson, unit)} />
            <ResultTile label="Miller" value={formatWeight(w.miller, unit)} />
            <ResultTile label="Hamwi" value={formatWeight(w.hamwi, unit)} />
          </dl>
          <p className="text-sm text-muted-foreground">
            Each formula adds a fixed amount per inch over 5 ft to a base weight (men / women:
            Devine 50 / 45.5 kg + 2.3 kg, Robinson 52 / 49 kg + 1.9 / 1.7 kg, Miller 56.2 / 53.1 kg
            + 1.41 / 1.36 kg, Hamwi 48 / 45.4 kg + 2.7 / 2.2 kg). They are rough guides, not
            targets, and ignore muscle.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter your height.</p>
      )}
    </div>
  );
}

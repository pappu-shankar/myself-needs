import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getGymSettings } from "@/modules/health";
import { DetailPage } from "@/components/patterns/page-templates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BmiCalculator } from "./bmi-calculator";
import { BodyFatCalculator } from "./body-fat-calculator";
import { CaloriesCalculator } from "./calories-calculator";
import { IdealWeight } from "./ideal-weight";
import { OneRmCalculator } from "./one-rm-calculator";
import { PlateCalculator } from "./plate-calculator";
import { RpeTool } from "./rpe-tool";
import { loadStepKg } from "./tool-utils";
import { TrainingMaxTool } from "./training-max";
import { UnitConverter } from "./unit-converter";
import { WarmupGenerator } from "./warmup-generator";

export const metadata: Metadata = {
  title: "Tools — Gym — Personal Life OS",
};

function Tool({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default async function GymToolsPage() {
  await requireUser();
  const settings = getGymSettings();
  const unit = settings.weightUnit;
  const stepKg = loadStepKg(settings.platesKg, unit);

  return (
    <DetailPage title="Tools">
      <div className="grid gap-6">
        <Tool title="Plate calculator">
          <PlateCalculator
            barWeightKg={settings.barWeightKg}
            platesKg={settings.platesKg}
            unit={unit}
          />
        </Tool>
        <Tool title="Warm-up generator">
          <WarmupGenerator
            barWeightKg={settings.barWeightKg}
            platesKg={settings.platesKg}
            stepKg={stepKg}
            unit={unit}
          />
        </Tool>
        <Tool title="1RM calculator">
          <OneRmCalculator formula={settings.e1rmFormula} unit={unit} />
        </Tool>
        <Tool title="RPE chart">
          <RpeTool stepKg={stepKg} unit={unit} />
        </Tool>
        <Tool title="Training max (5/3/1)">
          <TrainingMaxTool stepKg={stepKg} unit={unit} />
        </Tool>
        <Tool title="kg ↔ lb">
          <UnitConverter />
        </Tool>
        <Tool title="BMI calculator">
          <BmiCalculator unit={unit} />
        </Tool>
        <Tool title="Calories & macros">
          <CaloriesCalculator unit={unit} />
        </Tool>
        <Tool title="Body fat (US Navy)">
          <BodyFatCalculator unit={unit} />
        </Tool>
        <Tool title="Ideal weight">
          <IdealWeight unit={unit} />
        </Tool>
      </div>
    </DetailPage>
  );
}

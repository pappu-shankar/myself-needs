import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { CalculatorPage } from "../_components/calculator-page";
import { StepUpSipCalculator } from "./step-up-sip-calculator";

export const metadata: Metadata = {
  title: "Step-up SIP Calculator — Personal Life OS",
};

export default async function StepUpSipCalculatorPage() {
  await requireUser();
  return (
    <CalculatorPage title="Step-up SIP Calculator">
      <StepUpSipCalculator />
    </CalculatorPage>
  );
}

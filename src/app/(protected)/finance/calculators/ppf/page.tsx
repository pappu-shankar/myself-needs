import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { CalculatorPage } from "../_components/calculator-page";
import { PpfCalculator } from "./ppf-calculator";

export const metadata: Metadata = {
  title: "PPF Calculator — Personal Life OS",
};

export default async function PpfCalculatorPage() {
  await requireUser();
  return (
    <CalculatorPage title="PPF Calculator">
      <PpfCalculator />
    </CalculatorPage>
  );
}

import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { CalculatorPage } from "../_components/calculator-page";
import { SwpCalculator } from "./swp-calculator";

export const metadata: Metadata = {
  title: "SWP Calculator — Personal Life OS",
};

export default async function SwpCalculatorPage() {
  await requireUser();
  return (
    <CalculatorPage title="SWP Calculator">
      <SwpCalculator />
    </CalculatorPage>
  );
}

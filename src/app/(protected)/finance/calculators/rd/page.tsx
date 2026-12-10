import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { CalculatorPage } from "../_components/calculator-page";
import { RdCalculator } from "./rd-calculator";

export const metadata: Metadata = {
  title: "RD Calculator — Personal Life OS",
};

export default async function RdCalculatorPage() {
  await requireUser();
  return (
    <CalculatorPage title="RD Calculator">
      <RdCalculator />
    </CalculatorPage>
  );
}

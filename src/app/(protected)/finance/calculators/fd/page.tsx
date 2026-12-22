import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { CalculatorPage } from "../_components/calculator-page";
import { FdCalculator } from "./fd-calculator";

export const metadata: Metadata = {
  title: "FD Calculator — Personal Life OS",
};

export default async function FdCalculatorPage() {
  await requireUser();
  return (
    <CalculatorPage title="FD Calculator">
      <FdCalculator />
    </CalculatorPage>
  );
}

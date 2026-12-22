import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { CalculatorPage } from "../_components/calculator-page";
import { GstCalculator } from "./gst-calculator";

export const metadata: Metadata = {
  title: "GST Calculator — Personal Life OS",
};

export default async function GstCalculatorPage() {
  await requireUser();
  return (
    <CalculatorPage title="GST Calculator">
      <GstCalculator />
    </CalculatorPage>
  );
}

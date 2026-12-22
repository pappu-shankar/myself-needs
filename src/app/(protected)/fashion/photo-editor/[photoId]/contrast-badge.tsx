import { Badge } from "@/components/ui/badge";
import type { ContrastVerdict } from "@/modules/fashion/contracts";

const LABELS: Record<ContrastVerdict, string> = {
  pops: "Pops",
  washed_out: "Washed out",
  neutral: "Neutral",
};

const VARIANTS: Record<ContrastVerdict, "success" | "warning" | "secondary"> = {
  pops: "success",
  washed_out: "warning",
  neutral: "secondary",
};

export function ContrastBadge({ verdict }: { verdict: ContrastVerdict }) {
  return <Badge variant={VARIANTS[verdict]}>{LABELS[verdict]}</Badge>;
}

import Link from "next/link";
import type { UnusualSpendingFlag } from "@/modules/finance";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const MAX_SHOWN = 3;

/**
 * Spending well above a category's usual, judged against its last six full
 * months. Absent, not empty, when nothing stands out or history is too short:
 * an "all normal" card on every visit would teach people to skip it.
 */
export function UnusualSpendingCard({ flags }: { flags: readonly UnusualSpendingFlag[] }) {
  if (flags.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Unusual spending</h2>
        </CardTitle>
        <CardDescription>Compared with your last six months.</CardDescription>
        <CardAction>
          <Link href="/finance/reports" className="text-sm text-primary hover:underline">
            Reports
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2 text-sm">
          {flags.slice(0, MAX_SHOWN).map((flag) => (
            <li key={`${flag.kind}:${flag.categoryId}:${flag.currency}`} className="tabular-nums">
              {flag.why}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

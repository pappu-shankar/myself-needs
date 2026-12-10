import Link from "next/link";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

/** A few named figures beside the main content. Read-only: a link is how you go further. */
export function FactsCard({
  title,
  rows,
  href,
  link,
}: {
  title: string;
  rows: ReadonlyArray<{ label: string; value: React.ReactNode; hint?: string }>;
  href?: string;
  link?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {href && link && (
          <CardAction>
            <Link href={href} className="text-sm text-primary hover:underline">
              {link}
            </Link>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <dl className="divide-y">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <dt className="min-w-0 text-muted-foreground">{row.label}</dt>
              <dd className="text-right font-medium tabular-nums">
                {row.value}
                {row.hint && (
                  <span className="block text-xs font-normal text-muted-foreground">
                    {row.hint}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

/** One short thing worth knowing about the page next to it. */
export function TipCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-muted-foreground">{children}</CardContent>
    </Card>
  );
}

/** What to do next, each with the page that does it. */
export function NextCard({
  items,
}: {
  items: ReadonlyArray<{ title: string; detail: string; href: string; action: string }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Next</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.href} className="flex items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <Link href={item.href} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {item.action}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

import { StatTile as BaseStatTile } from "@/components/ui/stat-tile";

/** A labelled number with an optional unit; `detail` is plain-language context under it. */
export function StatTile({
  label,
  value,
  unit,
  detail,
}: {
  label: string;
  value: string;
  unit?: string;
  detail?: string;
}) {
  return (
    <BaseStatTile
      label={label}
      value={
        <>
          {value}
          {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
        </>
      }
      hint={detail}
    />
  );
}

/** The shape of a series over time. Decorative: state the figures in text beside it. */
export function Sparkline({ points, labels }: { points: number[]; labels: string[] }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const span = Math.max(...points) - min || 1;
  const line = points
    .map((value, i) => `${(i / (points.length - 1)) * 100},${36 - ((value - min) / span) * 32}`)
    .join(" ");
  return (
    <div aria-hidden="true">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-24 w-full">
        <polygon points={`0,40 ${line} 100,40`} className="fill-primary/10" />
        <polyline
          points={line}
          fill="none"
          className="stroke-primary"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div
        data-slot="sparkline-labels"
        className="mt-1 flex justify-between text-xs text-muted-foreground"
      >
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

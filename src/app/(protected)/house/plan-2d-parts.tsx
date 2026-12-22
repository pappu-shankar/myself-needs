export function DimensionLine({
  x1,
  y1,
  x2,
  y2,
  label,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
}) {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const tick = 0.08;
  const vertical = x1 === x2;

  return (
    <g
      className="pointer-events-none text-muted-foreground"
      stroke="currentColor"
      strokeWidth={0.02}
      vectorEffect="non-scaling-stroke"
    >
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line
        x1={x1 - (vertical ? tick : 0)}
        y1={y1 - (vertical ? 0 : tick)}
        x2={x1 + (vertical ? tick : 0)}
        y2={y1 + (vertical ? 0 : tick)}
      />
      <line
        x1={x2 - (vertical ? tick : 0)}
        y1={y2 - (vertical ? 0 : tick)}
        x2={x2 + (vertical ? tick : 0)}
        y2={y2 + (vertical ? 0 : tick)}
      />
      <text
        x={midX}
        y={midY}
        fontSize={0.16}
        textAnchor="middle"
        stroke="none"
        className="fill-muted-foreground"
        transform={vertical ? `rotate(-90 ${midX} ${midY})` : undefined}
      >
        {label}
      </text>
    </g>
  );
}

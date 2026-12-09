import { ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

// A donut with two parts, used by the loan and the medical tiles of the
// employee dashboard: the part that is used (or paid) and the part that is
// left. The big text in the middle is written by the caller.
export function BenefitRing(props: {
  usedAmount: number;
  leftAmount: number;
  usedColor: string;
  leftColor: string;
  centerValue: string;
  centerLabel: string;
}) {
  // With nothing to draw (for example no loan at all) the ring would be
  // empty, so we draw one grey circle instead.
  const hasData = props.usedAmount + props.leftAmount > 0;

  const slices = hasData
    ? [
        { name: "Used", value: props.usedAmount, color: props.usedColor },
        { name: "Left", value: props.leftAmount, color: props.leftColor },
      ]
    : [{ name: "Empty", value: 1, color: "#94a3b833" }];

  return (
    <div className="relative h-40 w-40 shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={slices}
            dataKey="value"
            innerRadius={52}
            outerRadius={72}
            startAngle={90}
            endAngle={-270}
            stroke="none"
            isAnimationActive={false}
          >
            {slices.map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold tabular-nums">{props.centerValue}</span>
        <span className="text-xs text-muted-foreground">{props.centerLabel}</span>
      </div>
    </div>
  );
}

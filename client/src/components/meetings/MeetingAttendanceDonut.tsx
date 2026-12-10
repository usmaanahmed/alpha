import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { CHART_TOOLTIP_STYLE } from "./meetingAnalytics";

// One slice of a donut.
export interface DonutSlice {
  key: string;
  name: string;
  value: number;
  color: string;
}

// A small donut with the total written in its hole and a title above it.
// A donut with nothing in it shows a grey ring and a dash, so three donuts in
// a row keep the same size.
export function MeetingAttendanceDonut(props: {
  title: string;
  slices: DonutSlice[];
  centerLabel: string;
}) {
  const drawn = props.slices.filter((slice) => slice.value > 0);
  const total = props.slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-sm font-medium">{props.title}</p>

      <div className="relative h-40 w-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={drawn.length > 0 ? drawn : [{ key: "empty", name: "", value: 1, color: "var(--muted)" }]}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="98%"
              paddingAngle={drawn.length > 1 ? 2 : 0}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {drawn.length > 0 ? (
                drawn.map((slice) => <Cell key={slice.key} fill={slice.color} />)
              ) : (
                <Cell fill="var(--muted)" />
              )}
            </Pie>
            {drawn.length > 0 ? <Tooltip contentStyle={CHART_TOOLTIP_STYLE} /> : null}
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-2xl font-bold tabular-nums leading-none">
            {total === 0 ? "-" : total}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">{props.centerLabel}</p>
        </div>
      </div>
    </div>
  );
}

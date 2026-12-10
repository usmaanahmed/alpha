import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TILE, TileHeader, TileGlow, TileEmpty, TileFigures, TileFigure } from "./MeetingTile";
import { buildDepartmentAnalysis, formatHours } from "./meetingAnalytics";
import type { DepartmentRow, TypeRow } from "./meetingAnalytics";
import type { Meeting } from "@/types/meeting.types";

const ROW_HEIGHT = 34;
const CHART_PADDING = 40;
// Only the busiest departments get a bar, like the other bar charts here.
const TOP_DEPARTMENTS = 8;

// One chart row: the department's name, and one number per meeting type.
// The type keys are ids, so a type's number lives under its own id.
interface DepartmentBar {
  name: string;
  row: DepartmentRow;
  [typeKey: string]: number | string | DepartmentRow;
}

// The little box that follows the mouse: the department, then every type.
function DepartmentTooltip(props: {
  active?: boolean;
  payload?: { payload: DepartmentBar }[];
  types: TypeRow[];
}) {
  if (!props.active || !props.payload || props.payload.length === 0) {
    return null;
  }

  const row = props.payload[0].payload.row;

  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="mb-1.5 flex items-baseline justify-between gap-4 font-semibold">
        {row.name}
        <span className="tabular-nums text-muted-foreground">
          {row.meetings} {row.meetings === 1 ? "meeting" : "meetings"}
        </span>
      </p>

      {props.types.map((type) =>
        row.byType[type.key] ? (
          <p key={type.key} className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: type.color }}
            />
            <span className="flex-1 text-muted-foreground">{type.name}</span>
            <span className="font-semibold tabular-nums">{row.byType[type.key]}</span>
          </p>
        ) : null
      )}

      <p className="mt-1.5 flex items-center justify-between gap-4 border-t border-border/60 pt-1.5">
        <span className="text-muted-foreground">Time in meetings</span>
        <span className="font-semibold tabular-nums">{formatHours(row.minutes)}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">People</span>
        <span className="font-semibold tabular-nums">{row.people}</span>
      </p>
    </div>
  );
}

// Which departments meet the most, and in which kinds of meeting.
//
// One bar per department, cut by meeting type with the type's own colour, so
// the chart answers "who meets" and "about what" together.
export function MeetingDepartmentChart(props: { meetings: Meeting[] }) {
  const analysis = buildDepartmentAnalysis(props.meetings);
  const shown = analysis.rows.slice(0, TOP_DEPARTMENTS);

  const bars: DepartmentBar[] = shown.map((row) => {
    const bar: DepartmentBar = { name: row.name, row: row };
    analysis.types.forEach((type) => {
      bar[type.key] = row.byType[type.key] || 0;
    });
    return bar;
  });

  const busiest = analysis.rows.length > 0 ? analysis.rows[0] : null;

  return (
    <div className={TILE}>
      <TileGlow className="bg-violet-500/15" />

      <TileHeader
        title="Meetings by department"
        subtitle="The meetings each department takes part in, cut by meeting type."
        right={
          analysis.rows.length > shown.length ? (
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              Top {shown.length} of {analysis.rows.length}
            </span>
          ) : null
        }
      />

      {busiest === null ? (
        <TileEmpty>No department has been invited to a meeting yet.</TileEmpty>
      ) : (
        <>
          <TileFigures>
            <TileFigure value={busiest.name} label="meets the most" />
            <TileFigure
              value={formatHours(busiest.minutes)}
              label={"across " + busiest.meetings + " meetings"}
              tone="small"
            />
          </TileFigures>

          {/* The legend of the meeting types, written once above the bars. */}
          <div className="relative mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            {analysis.types.map((type) => (
              <span
                key={type.key}
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: type.color }}
                />
                {type.name}
              </span>
            ))}
          </div>

          <div
            className="relative w-full"
            style={{ height: bars.length * ROW_HEIGHT + CHART_PADDING }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={bars}
                layout="vertical"
                margin={{ top: 4, right: 12, bottom: 0, left: 4 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  interval={0}
                />
                <Tooltip
                  content={<DepartmentTooltip types={analysis.types} />}
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                />

                {/* stackId puts the types of one department end to end in a
                    single bar. */}
                {analysis.types.map((type) => (
                  <Bar
                    key={type.key}
                    dataKey={type.key}
                    name={type.name}
                    stackId="types"
                    fill={type.color}
                    maxBarSize={20}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TILE, TileHeader, TileGlow, TileEmpty, TileFigures, TileFigure } from "./MeetingTile";
import { buildTypeRows, formatHours, percentOf } from "./meetingAnalytics";
import type { TypeRow } from "./meetingAnalytics";
import { formatDuration } from "@/types/meeting.types";
import type { Meeting } from "@/types/meeting.types";
import { MeetingTypeIcon } from "@/components/meetings/MeetingTypeIcon";

const ROW_HEIGHT = 34;
const CHART_PADDING = 40;

// The little box that follows the mouse: the type and what it adds up to.
function TypeTooltip(props: {
  active?: boolean;
  payload?: { payload: TypeRow }[];
}) {
  if (!props.active || !props.payload || props.payload.length === 0) {
    return null;
  }

  const row = props.payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold">{row.name}</p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Meetings</span>
        <span className="font-semibold tabular-nums">{row.count}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Time booked</span>
        <span className="font-semibold tabular-nums">{formatHours(row.minutes)}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Average length</span>
        <span className="font-semibold tabular-nums">
          {formatDuration(row.averageMinutes)}
        </span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Called off</span>
        <span className="font-semibold tabular-nums">{row.cancelled}</span>
      </p>
    </div>
  );
}

// Which kinds of meeting the workspace holds, and what each kind costs.
//
// The bar says how many, and the line under the chart says how long they run
// and how often they are called off, so a type that is both long and often
// cancelled stands out.
export function MeetingTypeChart(props: { meetings: Meeting[] }) {
  const rows = buildTypeRows(props.meetings);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const totalMinutes = rows.reduce((sum, row) => sum + row.minutes, 0);

  return (
    <div className={TILE}>
      <TileGlow className="bg-indigo-500/15" />

      <TileHeader
        title="Meetings by type"
        subtitle="How many meetings each kind has, how long they run, and how often they are called off."
      />

      {rows.length === 0 ? (
        <TileEmpty>No meeting to count yet.</TileEmpty>
      ) : (
        <>
          <TileFigures>
            <TileFigure value={rows[0].name} label="is the most common type" />
            <TileFigure
              value={formatHours(totalMinutes)}
              label={"across " + total + " meetings"}
              tone="small"
            />
          </TileFigures>

          <div
            className="relative w-full"
            style={{ height: rows.length * ROW_HEIGHT + CHART_PADDING }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows}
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
                  content={<TypeTooltip />}
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                />
                <Bar dataKey="count" maxBarSize={20} radius={[0, 4, 4, 0]}>
                  {rows.map((row) => (
                    <Cell key={row.key} fill={row.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* The numbers behind every bar, written out: colour is never the
              only clue. */}
          <div className="relative mt-3 flex flex-col gap-2 border-t border-border/60 pt-3">
            {rows.map((row) => (
              <div key={row.key} className="flex items-center gap-2.5">
                {row.icon !== "" ? (
                  <MeetingTypeIcon icon={row.icon} color={row.color} />
                ) : (
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                )}
                <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                  {row.name}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDuration(row.averageMinutes)} avg
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {row.cancelRate}% called off
                </span>
                <span className="w-8 shrink-0 text-right text-sm font-semibold tabular-nums">
                  {row.count}
                </span>
                <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                  {percentOf(row.count, total)}%
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

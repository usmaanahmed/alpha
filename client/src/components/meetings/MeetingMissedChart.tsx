import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TILE, TileHeader, TileGlow, TileEmpty } from "./MeetingTile";
import { buildMissedByPerson } from "./meetingAnalytics";
import type { MissedPersonRow } from "./meetingAnalytics";
import type { Meeting } from "@/types/meeting.types";

const ROW_HEIGHT = 34;
const CHART_PADDING = 40;

// The little box that follows the mouse: the person, then how they missed.
function MissedTooltip(props: {
  active?: boolean;
  payload?: { payload: MissedPersonRow }[];
}) {
  if (!props.active || !props.payload || props.payload.length === 0) {
    return null;
  }

  const person = props.payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{person.name}</p>
      <p className="mb-1.5 text-muted-foreground">{person.department}</p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Did not attend the call</span>
        <span className="font-semibold tabular-nums">{person.callNotAttended}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Absent</span>
        <span className="font-semibold tabular-nums">{person.absent}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Meetings attended</span>
        <span className="font-semibold tabular-nums">{person.attended}</span>
      </p>
    </div>
  );
}

// Who misses the meetings they are invited to: the people the organizer
// marked as missing, with the reason, so the bar says WHY as well.
export function MeetingMissedChart(props: { meetings: Meeting[] }) {
  const result = buildMissedByPerson(props.meetings);

  return (
    <div className={TILE}>
      <TileGlow className="bg-rose-500/15" />

      <TileHeader
        title="Who misses meetings"
        subtitle="People marked as missing from a meeting, by the reason the organizer gave."
        right={
          result.peopleCount > result.top.length ? (
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              Top {result.top.length} of {result.peopleCount}
            </span>
          ) : null
        }
      />

      {result.top.length === 0 ? (
        <TileEmpty>Nobody has been marked as missing yet.</TileEmpty>
      ) : (
        <>
          <div className="relative mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-[#d97706]" />
              Did not attend the call
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-[#dc2626]" />
              Absent
            </span>
            <span className="ml-auto text-xs text-muted-foreground">
              {result.totalMissed} missed in total
            </span>
          </div>

          <div
            className="relative w-full"
            style={{ height: result.top.length * ROW_HEIGHT + CHART_PADDING }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={result.top}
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
                  dataKey="shortName"
                  width={96}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  interval={0}
                />
                <Tooltip
                  content={<MissedTooltip />}
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                />
                <Bar dataKey="callNotAttended" stackId="missed" fill="#d97706" maxBarSize={20} />
                <Bar dataKey="absent" stackId="missed" fill="#dc2626" maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}

import { TILE, TileHeader, TileGlow, TileEmpty, TileFigures, TileFigure } from "./MeetingTile";
import { MeetingAttendanceDonut } from "./MeetingAttendanceDonut";
import { MeetingTypeIcon } from "./MeetingTypeIcon";
import { buildMyAttendance } from "./meetingAnalytics";
import { getMissedReasonLabel } from "@/types/meeting.types";
import type { Meeting } from "@/types/meeting.types";

// The colours of the two outcomes. Missed is red and attended is green, and
// every number is also written, so colour is never the only clue.
const ATTENDED_COLOR = "#059669";
const MISSED_COLOR = "#dc2626";

// The employee's own meeting record: how many meetings they came to and how
// many they missed, and three donuts that cut the same meetings by meeting
// type, by the ones attended and by the ones missed.
export function MyMeetingAttendancePanel(props: { meetings: Meeting[] }) {
  const record = buildMyAttendance(props.meetings);
  const heldTotal = record.attended + record.missed;

  return (
    <div className={TILE}>
      <TileGlow className="bg-emerald-500/15" />

      <TileHeader
        title="My meeting record"
        subtitle="The meetings you were invited to that have started: the ones you came to and the ones you missed."
      />

      {heldTotal === 0 ? (
        <TileEmpty>
          None of your meetings has started yet, so there is nothing to count.
        </TileEmpty>
      ) : (
        <>
          <TileFigures>
            <TileFigure value={String(record.attended)} label="attended" />
            <TileFigure value={String(record.missed)} label="missed" tone="small" />
            <TileFigure
              value={record.attendanceRate + "%"}
              label="attendance"
              tone="small"
            />
          </TileFigures>

          {/* The three donuts: all meetings by type, then attended by type,
              then missed by type. A type keeps one colour in all three. */}
          <div className="relative grid gap-6 sm:grid-cols-3">
            <MeetingAttendanceDonut
              title="By meeting type"
              centerLabel="meetings"
              slices={record.byType.map((row) => ({
                key: row.key,
                name: row.name,
                value: row.total,
                color: row.color,
              }))}
            />
            <MeetingAttendanceDonut
              title="Attended"
              centerLabel="attended"
              slices={record.byType.map((row) => ({
                key: row.key,
                name: row.name,
                value: row.attended,
                color: row.color,
              }))}
            />
            <MeetingAttendanceDonut
              title="Missed"
              centerLabel="missed"
              slices={record.byType.map((row) => ({
                key: row.key,
                name: row.name,
                value: row.missed,
                color: row.color,
              }))}
            />
          </div>

          {/* The numbers behind the donuts, one line per meeting type. */}
          <div className="relative mt-5 flex flex-col gap-2 border-t border-border/60 pt-3">
            {record.byType.map((row) => (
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
                <span className="shrink-0 text-xs tabular-nums" style={{ color: ATTENDED_COLOR }}>
                  {row.attended} attended
                </span>
                <span className="shrink-0 text-xs tabular-nums" style={{ color: MISSED_COLOR }}>
                  {row.missed} missed
                </span>
              </div>
            ))}

            {record.reasons.length > 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Reasons for missing:{" "}
                {record.reasons
                  .map((item) => getMissedReasonLabel(item.reason) + " (" + item.count + ")")
                  .join(", ")}
              </p>
            ) : null}
            {record.declined > 0 ? (
              <p className="text-xs text-muted-foreground">
                {record.declined} meeting{record.declined === 1 ? "" : "s"} you declined
                {record.declined === 1 ? " is" : " are"} not counted.
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

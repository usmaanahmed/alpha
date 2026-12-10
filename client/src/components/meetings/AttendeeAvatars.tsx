import { Avatar } from "@/components/common/Avatar";
import { cn } from "@/lib/utils";
import type { MeetingAttendee } from "@/types/meeting.types";

// The faces of the invited people, overlapping a little like a stack of
// cards: the first few pictures, then a "+3" circle for everybody else.
//
// onDark is for the dark "Next up" card. There the ring that cuts each face
// out of the one behind it has to be the dark colour of that card, not the
// white of a normal card.
export function AttendeeAvatars(props: {
  attendees: MeetingAttendee[];
  max: number;
  onDark?: boolean;
}) {
  if (props.attendees.length === 0) {
    return null;
  }

  const shown = props.attendees.slice(0, props.max);
  const hiddenCount = props.attendees.length - shown.length;

  const ringClass = props.onDark ? "ring-2 ring-sidebar" : "ring-2 ring-card";

  // Every name in one tooltip, so the "+3" can still be read on hover.
  const allNames = props.attendees
    .map((attendee) => attendee.employee?.name || "?")
    .join(", ");

  return (
    <span className="flex items-center -space-x-2" title={allNames}>
      {shown.map((attendee) => (
        <Avatar
          key={attendee._id}
          name={attendee.employee?.name || "?"}
          photo={attendee.employee?.photo || ""}
          size="sm"
          className={ringClass}
        />
      ))}

      {hiddenCount > 0 ? (
        <span
          className={cn(
            "flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums",
            ringClass,
            props.onDark
              ? "bg-white/15 text-sidebar-foreground"
              : "bg-muted text-muted-foreground"
          )}
        >
          +{hiddenCount}
        </span>
      ) : null}
    </span>
  );
}

import { MeetingTypeIcon } from "@/components/meetings/MeetingTypeIcon";
import type { MeetingCategory } from "@/types/meeting.types";

// The icon and the name of a meeting type, in one small chip. A meeting with
// no type shows nothing.
export function MeetingTypeBadge(props: { category: MeetingCategory | null }) {
  if (!props.category) {
    return null;
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 py-0.5 pl-1 pr-2 text-xs font-medium">
      <MeetingTypeIcon icon={props.category.icon} color={props.category.color} />
      {props.category.name}
    </span>
  );
}

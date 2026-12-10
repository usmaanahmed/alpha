import { Users } from "lucide-react";
import { ICON_BY_KEY } from "@/lib/meetingTypeIcons";

// A small coloured square with the type's icon inside, used wherever a
// meeting type is shown. An icon word we do not know gets the team icon.
export function MeetingTypeIcon(props: {
  icon: string;
  color: string;
  size?: "sm" | "md";
}) {
  const Icon = ICON_BY_KEY[props.icon] || Users;
  const small = props.size !== "md";

  return (
    <span
      className={
        "flex shrink-0 items-center justify-center rounded-md " +
        (small ? "h-5 w-5" : "h-8 w-8")
      }
      style={{ backgroundColor: props.color + "26", color: props.color }}
    >
      <Icon className={small ? "h-3 w-3" : "h-4 w-4"} />
    </span>
  );
}

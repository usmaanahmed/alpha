import { ClipboardList } from "lucide-react";
import { TASK_ICON_BY_KEY } from "@/lib/taskTypeIcons";

// A small coloured square with the type's icon inside, used wherever a task
// type is shown. An icon word we do not know gets the clipboard.
export function TaskTypeIcon(props: {
  icon: string;
  color: string;
  size?: "sm" | "md";
}) {
  const Icon = TASK_ICON_BY_KEY[props.icon] || ClipboardList;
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

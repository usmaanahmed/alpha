import { TaskTypeIcon } from "@/components/tasks/TaskTypeIcon";
import type { TaskTypeInfo } from "@/types/task.types";

// The icon and the name of a task type, in one small chip. A task with no
// type shows nothing.
export function TaskTypeBadge(props: { taskType: TaskTypeInfo | null | undefined }) {
  if (!props.taskType) {
    return null;
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 py-0.5 pl-1 pr-2 text-xs font-medium">
      <TaskTypeIcon icon={props.taskType.icon} color={props.taskType.color} />
      {props.taskType.name}
    </span>
  );
}

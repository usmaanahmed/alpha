import { Timer } from "lucide-react";
import { formatTaskDuration } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { Task } from "@/types/task.types";

// "Completed in 2 days 3 hrs": the time between the task being given to the
// person and the task being completed. A task that is not completed yet
// shows nothing.
export function TaskDuration(props: { task: Task; className?: string }) {
  const task = props.task;

  if (task.status !== "completed" || !task.completedAt) {
    return null;
  }

  // The last line of the timeline is when the task reached the person who
  // has it now. Very old tasks have no timeline, so we use the created date.
  const history = task.assignmentHistory || [];
  const lastLine = history[history.length - 1];
  const assignedAt = lastLine ? lastLine.at : task.createdAt;

  const milliseconds = new Date(task.completedAt).getTime() - new Date(assignedAt).getTime();
  const minutes = Math.floor(milliseconds / 60000);

  return (
    <span className={cn("inline-flex items-center gap-1", props.className)}>
      <Timer className="h-3 w-3 shrink-0" />
      {"Completed in " + formatTaskDuration(minutes)}
    </span>
  );
}

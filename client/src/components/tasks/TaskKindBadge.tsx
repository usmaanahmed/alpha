import { HandHelping } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Task } from "@/types/task.types";
import { isRequest } from "@/types/task.types";

// The sky blue "Request" mark.
//
// A request is work an employee sent UP: to a manager, or to the
// organization itself. It works exactly like a task, so this badge is the
// only thing that tells the two apart. A normal task shows nothing.
export function TaskKindBadge(props: { task: Task }) {
  if (!isRequest(props.task)) {
    return null;
  }

  return (
    <Badge variant="request">
      <HandHelping className="h-3 w-3" />
      Request
    </Badge>
  );
}

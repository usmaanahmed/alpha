import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { TaskWorkspace } from "@/components/tasks/TaskWorkspace";
import { TaskStatusDialog } from "@/components/tasks/TaskStatusDialog";
import { TaskRequestDialog } from "@/components/tasks/TaskRequestDialog";
import { TaskRequestTable } from "@/components/tasks/TaskRequestTable";
import { useTasks } from "@/hooks/useTasks";
import { useMyTaskRequests } from "@/hooks/useTaskRequests";
import type { Task } from "@/types/task.types";

// The tasks I received. An employee cannot create a task: they can only move
// a task to another status and write a remark. To get a new task they send a
// request, and the task is created for them when somebody approves it.
export function MyTasksPage() {
  const tasksQuery = useTasks("assigned");
  const requestsQuery = useMyTaskRequests();

  const [taskToUpdateStatus, setTaskToUpdateStatus] = useState<Task | null>(null);
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  const myRequests = requestsQuery.data || [];

  return (
    <div>
      <PageHeader
        title="My Tasks"
        description="The tasks your organization or your manager gave to you. Drag a card to move the task to another status."
        action={
          <Button onClick={() => setIsRequestOpen(true)}>
            <Plus className="h-4 w-4" />
            Request a task
          </Button>
        }
      />

      <TaskWorkspace
        tasks={tasksQuery.data || []}
        isLoading={tasksQuery.isLoading}
        // Every task here is mine, so that line is hidden on the cards.
        showAssignee={false}
        // An employee has few tasks and only wants to know what to do
        // next, which is exactly what the board shows.
        defaultView="board"
        onUpdateStatus={setTaskToUpdateStatus}
      />

      <TaskStatusDialog
        task={taskToUpdateStatus}
        onClose={() => setTaskToUpdateStatus(null)}
      />

      {/* The requests I sent, so I can see which ones still wait for an answer. */}
      {myRequests.length > 0 ? (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">My task requests</h2>
          <TaskRequestTable
            data={myRequests}
            isLoading={requestsQuery.isLoading}
            isFetching={requestsQuery.isFetching}
            showEmployee={false}
          />
        </div>
      ) : null}

      <TaskRequestDialog
        key={isRequestOpen ? "open" : "closed"}
        isOpen={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
      />
    </div>
  );
}

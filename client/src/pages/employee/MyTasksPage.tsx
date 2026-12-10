import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { TaskWorkspace } from "@/components/tasks/TaskWorkspace";
import { TaskStatusDialog } from "@/components/tasks/TaskStatusDialog";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { TaskRequestTable } from "@/components/tasks/TaskRequestTable";
import { useTasks } from "@/hooks/useTasks";
import { useMyTaskRequests } from "@/hooks/useTaskRequests";
import type { Task } from "@/types/task.types";

// The tasks and requests I received.
//
// "Create Task" opens the very same form the organization uses. Whoever I
// choose decides the name of what I send: a colleague gets a task, a
// manager or the organization gets a request. The ones I sent are on the
// "Given Tasks" page (or "Team Tasks" for a manager or a team lead).
export function MyTasksPage() {
  const tasksQuery = useTasks("assigned");
  const requestsQuery = useMyTaskRequests();

  const [taskToUpdateStatus, setTaskToUpdateStatus] = useState<Task | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Task requests of the old kind ("please give me this task"). New ones
  // cannot be sent anymore, but the old answers stay readable here.
  const myRequests = requestsQuery.data || [];

  return (
    <div>
      <PageHeader
        title="My Tasks"
        description="The tasks and requests you received. Drag a card to move it to another status."
        action={
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Task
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

      {/* The old task requests I sent, with the answer each one got. */}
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

      {/* A new task is never edited from here, so task is always null. */}
      <TaskFormDialog
        isOpen={isFormOpen}
        task={null}
        onClose={() => setIsFormOpen(false)}
      />
    </div>
  );
}

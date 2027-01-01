import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { TaskWorkspace } from "@/components/tasks/TaskWorkspace";
import { TaskStatusDialog } from "@/components/tasks/TaskStatusDialog";
import { TaskFormDialog } from "@/components/tasks/TaskFormDialog";
import { useTasks } from "@/hooks/useTasks";
import type { Task } from "@/types/task.types";

// The tasks and requests I received, and the ones I gave. The buttons above
// the board show only one of the two.
//
// "Create Task" opens the very same form the organization uses. Whoever I
// choose decides the name of what I send: a colleague gets a task, a
// manager or the organization gets a request.
export function MyTasksPage() {
  const tasksQuery = useTasks("mine");

  const [taskToUpdateStatus, setTaskToUpdateStatus] = useState<Task | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  return (
    <div>
      <PageHeader
        title="My Tasks"
        description="The tasks you received and the ones you assigned. Drag a card to move it to another status."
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
        // Tasks I gave are here too, so the card has to say who has each one.
        showAssignee={true}
        showDirectionFilter={true}
        // An employee has few tasks and only wants to know what to do
        // next, which is exactly what the board shows.
        defaultView="board"
        onUpdateStatus={setTaskToUpdateStatus}
      />

      <TaskStatusDialog
        task={taskToUpdateStatus}
        onClose={() => setTaskToUpdateStatus(null)}
      />

      {/* A new task is never edited from here, so task is always null. */}
      <TaskFormDialog
        isOpen={isFormOpen}
        task={null}
        onClose={() => setIsFormOpen(false)}
      />
    </div>
  );
}

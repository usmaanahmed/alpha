import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useCreateTaskRequest } from '@/hooks/useTaskRequests'
import { TASK_PRIORITY_OPTIONS } from '@/types/task.types'
import type { TaskPriority } from '@/types/task.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

// The window where an employee asks for a task.
//
// An employee cannot create a task. This only sends a request: when somebody
// approves it, the task appears in My Tasks.
//
// The page gives it a new key each time it opens, so the form starts empty.
export function TaskRequestDialog(props: { isOpen: boolean; onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [dueDate, setDueDate] = useState('')

  const createRequest = useCreateTaskRequest()

  const titleIsTooShort = title.trim().length < 3
  const canSubmit = !titleIsTooShort && !createRequest.isPending

  function submit() {
    createRequest.mutate(
      {
        title: title.trim(),
        description: description.trim(),
        priority: priority,
        dueDate: dueDate,
      },
      { onSuccess: props.onClose }
    )
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a task</DialogTitle>
          <DialogDescription>
            Tell your manager or organization what you want to work on. The task is created for
            you once somebody approves it.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-request-title">Title</Label>
            <Input
              id="task-request-title"
              placeholder="For example: Prepare the monthly report"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="task-request-description">Description (optional)</Label>
            <Textarea
              id="task-request-description"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as TaskPriority)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a priority" />
                </SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="task-request-due">Due date (optional)</Label>
              <Input
                id="task-request-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={props.onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={!canSubmit} onClick={submit}>
            {createRequest.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

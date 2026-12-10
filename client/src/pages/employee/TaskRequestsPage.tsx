import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { TaskRequestTable } from '@/components/tasks/TaskRequestTable'
import { RequestAnswerDialog } from '@/components/requests/RequestAnswerDialog'
import { useTaskRequests, useAnswerTaskRequest } from '@/hooks/useTaskRequests'
import type { TaskRequest } from '@/types/taskRequest.types'

// "Task Requests": the people who give tasks see what their employees asked
// for and approve or reject each one. Approving creates the task for that
// employee. A rejection must carry a reason.
export function TaskRequestsPage() {
  const requestsQuery = useTaskRequests()
  const answerRequest = useAnswerTaskRequest()

  const [answering, setAnswering] = useState<{
    request: TaskRequest
    decision: 'approve' | 'reject'
  } | null>(null)

  function confirmAnswer(note: string) {
    if (!answering) {
      return
    }

    answerRequest.mutate(
      { id: answering.request._id, decision: answering.decision, decisionNote: note },
      { onSuccess: () => setAnswering(null) }
    )
  }

  let summary = ''

  if (answering) {
    const name = answering.request.employee ? answering.request.employee.name : 'Employee'
    summary = name + ' - ' + answering.request.title
  }

  return (
    <div>
      <PageHeader
        title="Task Requests"
        description="The tasks your people asked for. Approving a request creates the task for that employee."
      />

      <TaskRequestTable
        data={requestsQuery.data || []}
        isLoading={requestsQuery.isLoading}
        isFetching={requestsQuery.isFetching}
        showEmployee={true}
        onAnswer={(request, decision) => setAnswering({ request: request, decision: decision })}
      />

      <RequestAnswerDialog
        key={answering ? answering.request._id + answering.decision : 'closed'}
        decision={answering ? answering.decision : null}
        summary={summary}
        isPending={answerRequest.isPending}
        onConfirm={confirmAnswer}
        onClose={() => setAnswering(null)}
      />
    </div>
  )
}

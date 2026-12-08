import { formatRequestDateTime } from '@/types/request.types'
import type { RequestStatus } from '@/types/request.types'

// Says when and by whom a request was answered, and the reason when it was
// rejected. A request nobody answered yet just says it is waiting.
export function RequestDecisionCell(props: {
  status: RequestStatus
  decidedAt: string | null
  decidedByName: string
  decisionNote: string
}) {
  if (props.status === 'pending') {
    return <span className="text-xs text-muted-foreground">Waiting for an answer</span>
  }

  const word = props.status === 'approved' ? 'Approved' : 'Rejected'

  return (
    <div className="flex max-w-64 flex-col gap-0.5 text-xs">
      <span className="font-medium">
        {word} on {formatRequestDateTime(props.decidedAt)}
      </span>
      {props.decidedByName ? (
        <span className="text-muted-foreground">by {props.decidedByName}</span>
      ) : null}
      {props.decisionNote ? (
        <span className="whitespace-normal text-muted-foreground">Note: {props.decisionNote}</span>
      ) : null}
    </div>
  )
}

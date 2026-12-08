import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { MedicalRequestTable } from '@/components/medical/MedicalRequestTable'
import { RequestAnswerDialog } from '@/components/requests/RequestAnswerDialog'
import { useMedicalRequests, useAnswerMedicalRequest } from '@/hooks/useMedical'
import { formatMoney } from '@/types/salary.types'
import type { MedicalClaim } from '@/types/medical.types'

// "Medical Requests": the people who answer see every request and approve or
// reject it. A rejection must carry a reason.
export function MedicalRequestsPage() {
  const requestsQuery = useMedicalRequests()
  const answerRequest = useAnswerMedicalRequest()

  const [answering, setAnswering] = useState<{
    claim: MedicalClaim
    decision: 'approve' | 'reject'
  } | null>(null)

  function confirmAnswer(note: string) {
    if (!answering) {
      return
    }

    answerRequest.mutate(
      { id: answering.claim._id, decision: answering.decision, decisionNote: note },
      { onSuccess: () => setAnswering(null) }
    )
  }

  let summary = ''

  if (answering) {
    const name = answering.claim.employee ? answering.claim.employee.name : 'Employee'
    summary = name + ' - medical claim of PKR ' + formatMoney(answering.claim.amount)
  }

  return (
    <div>
      <PageHeader
        title="Medical Requests"
        description="The medical facility the employees asked for. Approve or reject each one."
      />

      <MedicalRequestTable
        data={requestsQuery.data || []}
        isLoading={requestsQuery.isLoading}
        isFetching={requestsQuery.isFetching}
        showEmployee={true}
        onAnswer={(claim, decision) => setAnswering({ claim: claim, decision: decision })}
      />

      <RequestAnswerDialog
        key={answering ? answering.claim._id + answering.decision : 'closed'}
        decision={answering ? answering.decision : null}
        summary={summary}
        isPending={answerRequest.isPending}
        onConfirm={confirmAnswer}
        onClose={() => setAnswering(null)}
      />
    </div>
  )
}

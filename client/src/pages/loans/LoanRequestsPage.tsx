import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { LoanRequestTable } from '@/components/loans/LoanRequestTable'
import { CarLoanApproveDialog } from '@/components/loans/CarLoanApproveDialog'
import { RequestAnswerDialog } from '@/components/requests/RequestAnswerDialog'
import { useLoanRequests, useAnswerLoanRequest } from '@/hooks/useLoanRequests'
import { formatMoney } from '@/types/salary.types'
import type { LoanRequest } from '@/types/loanRequest.types'

// "Loan Requests": the people who answer see every request and approve or
// reject it. A rejection must carry a reason.
export function LoanRequestsPage() {
  const requestsQuery = useLoanRequests()
  const answerRequest = useAnswerLoanRequest()

  const [answering, setAnswering] = useState<{
    request: LoanRequest
    decision: 'approve' | 'reject'
  } | null>(null)

  // Approving a car loan asks for the down payment percent first.
  const isCarApproval =
    answering !== null && answering.decision === 'approve' && answering.request.loanType === 'car'

  function confirmCarApproval(downPaymentPercent: number, note: string) {
    if (!answering) {
      return
    }

    answerRequest.mutate(
      {
        id: answering.request._id,
        decision: 'approve',
        decisionNote: note,
        downPaymentPercent: downPaymentPercent,
      },
      { onSuccess: () => setAnswering(null) }
    )
  }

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
    const request = answering.request
    const name = request.employee ? request.employee.name : 'Employee'
    const what = request.loanType === 'car' ? 'car loan' : 'loan'
    summary = name + ' - ' + what + ' of PKR ' + formatMoney(request.amount)
  }

  return (
    <div>
      <PageHeader
        title="Loan Requests"
        description="The loans the employees asked for. Approve or reject each one."
      />

      <LoanRequestTable
        data={requestsQuery.data || []}
        isLoading={requestsQuery.isLoading}
        isFetching={requestsQuery.isFetching}
        showEmployee={true}
        onAnswer={(request, decision) => setAnswering({ request: request, decision: decision })}
      />

      <RequestAnswerDialog
        key={answering ? answering.request._id + answering.decision : 'closed'}
        decision={answering && !isCarApproval ? answering.decision : null}
        summary={summary}
        isPending={answerRequest.isPending}
        onConfirm={confirmAnswer}
        onClose={() => setAnswering(null)}
      />

      <CarLoanApproveDialog
        key={isCarApproval && answering ? answering.request._id : 'closed'}
        request={isCarApproval && answering ? answering.request : null}
        isPending={answerRequest.isPending}
        onConfirm={confirmCarApproval}
        onClose={() => setAnswering(null)}
      />
    </div>
  )
}

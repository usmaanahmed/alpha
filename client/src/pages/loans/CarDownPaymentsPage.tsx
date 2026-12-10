import { PageHeader } from '@/components/common/PageHeader'
import { LoanRequestTable } from '@/components/loans/LoanRequestTable'
import { DownPaymentAnalytics } from '@/components/loans/DownPaymentAnalytics'
import { useLoanRequests, useMarkDownPaymentPaid } from '@/hooks/useLoanRequests'

// "Car Down Payments": every approved car loan with its down payment. The
// down payment is not taken from the salary, so after it is paid to the car
// seller the organization presses "Mark as paid".
export function CarDownPaymentsPage() {
  const requestsQuery = useLoanRequests()
  const markPaid = useMarkDownPaymentPaid()

  // Only the approved car loans have a down payment.
  const carLoans = (requestsQuery.data || []).filter(
    (request) => request.loanType === 'car' && request.downPaymentStatus !== 'none'
  )

  return (
    <div>
      <PageHeader
        title="Car Down Payments"
        description="The down payments of the approved car loans. Mark each one as paid once it is done."
      />

      <DownPaymentAnalytics requests={carLoans} />

      <LoanRequestTable
        data={carLoans}
        isLoading={requestsQuery.isLoading}
        isFetching={requestsQuery.isFetching}
        showEmployee={true}
        hideAnswerColumns={true}
        emptyTitle="No car down payment yet"
        onMarkDownPaymentPaid={(request) => markPaid.mutate(request._id)}
      />
    </div>
  )
}

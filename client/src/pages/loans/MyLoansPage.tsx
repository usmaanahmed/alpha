import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { MyCarLoanPanel } from '@/components/loans/MyCarLoanPanel'
import { DownPaymentAnalytics } from '@/components/loans/DownPaymentAnalytics'
import { LoanRequestTable } from '@/components/loans/LoanRequestTable'
import { ApplyLoanRequestDialog } from '@/components/loans/ApplyLoanRequestDialog'
import { useMyLoanRequests } from '@/hooks/useLoanRequests'
import { formatMoney } from '@/types/salary.types'

// "My Loans": the employee asks for a loan and follows every request.
export function MyLoansPage() {
  const requestsQuery = useMyLoanRequests()
  const [isApplyOpen, setIsApplyOpen] = useState(false)

  const rules = requestsQuery.data ? requestsQuery.data.rules : null
  const myRequests = requestsQuery.data ? requestsQuery.data.requests : []

  // The approved car loans (they have a down payment).
  const approvedCarLoans = myRequests.filter((request) => request.downPaymentStatus !== 'none')

  return (
    <div>
      <PageHeader
        title="My Loans"
        description={
          rules
            ? 'You can take a loan of up to PKR ' +
              formatMoney(rules.maxLoanAmount) +
              (rules.canApplyCarLoan ? ', or a car loan paid in up to 5 years.' : '.')
            : 'Ask for a loan and follow the answer.'
        }
        action={
          <Button disabled={!rules} onClick={() => setIsApplyOpen(true)}>
            <Plus className="h-4 w-4" />
            Apply for Loan
          </Button>
        }
      />

      {approvedCarLoans.length > 0 ? <DownPaymentAnalytics requests={approvedCarLoans} /> : null}
      <MyCarLoanPanel requests={myRequests} />

      <LoanRequestTable
        data={myRequests}
        isLoading={requestsQuery.isLoading}
        isFetching={requestsQuery.isFetching}
        showEmployee={false}
      />

      {rules ? (
        <ApplyLoanRequestDialog
          key={isApplyOpen ? 'open' : 'closed'}
          isOpen={isApplyOpen}
          rules={rules}
          onClose={() => setIsApplyOpen(false)}
        />
      ) : null}
    </div>
  )
}

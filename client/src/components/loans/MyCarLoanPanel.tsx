import { Car } from 'lucide-react'
import { DownPaymentStatusBadge } from '@/components/loans/DownPaymentStatusBadge'
import { formatMoney } from '@/types/salary.types'
import { formatRequestDateTime } from '@/types/request.types'
import type { LoanRequest } from '@/types/loanRequest.types'

// The approved car loans of the employee, explained in plain words: the down
// payment, what the company pays and what the employee pays every month.
export function MyCarLoanPanel(props: { requests: LoanRequest[] }) {
  const approvedCarLoans = props.requests.filter(
    (request) => request.loanType === 'car' && request.status === 'approved'
  )

  if (approvedCarLoans.length === 0) {
    return null
  }

  return (
    <div className="mb-4 flex flex-col gap-3">
      {approvedCarLoans.map((request) => (
        <div key={request._id} className="rounded-2xl border border-border/70 bg-card p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 font-semibold">
              <Car className="h-4 w-4 text-primary" />
              {request.carCompany} {request.carName} - approved car loan
            </p>
            <DownPaymentStatusBadge status={request.downPaymentStatus} />
          </div>

          <ul className="flex flex-col gap-1.5 text-sm">
            <li>
              Car price is <b>PKR {formatMoney(request.amount)}</b>. Your down payment is{' '}
              <b>PKR {formatMoney(request.downPayment)}</b> ({request.downPaymentPercent}% of the
              price).
            </li>
            <li>
              The company pays <b>50% (PKR {formatMoney(request.companyDownPayment)})</b> of the
              down payment and you pay <b>PKR {formatMoney(request.employeeDownPayment)}</b>. It is
              not deducted from your salary.
            </li>
            <li>
              The rest, <b>PKR {formatMoney(request.financedAmount)}</b>, is paid in{' '}
              {request.months} months. The company pays{' '}
              <b>PKR {formatMoney(request.companyMonthly)}</b> every month and your installment is{' '}
              <b>PKR {formatMoney(request.employeeMonthly)}</b> per month, taken from your payslip.
            </li>
          </ul>

          <p className="mt-3 text-xs text-muted-foreground">
            {request.downPaymentStatus === 'paid'
              ? 'Down payment paid on ' +
                formatRequestDateTime(request.downPaymentPaidAt || request.decidedAt || '')
              : 'The organization has not marked the down payment as paid yet.'}
          </p>
        </div>
      ))}
    </div>
  )
}

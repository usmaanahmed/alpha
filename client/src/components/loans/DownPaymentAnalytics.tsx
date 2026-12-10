import { BenefitRing } from '@/components/dashboard/BenefitRing'
import { formatMoney } from '@/types/salary.types'
import type { LoanRequest } from '@/types/loanRequest.types'

// One thin bar with a label above it: how much of "total" is "part".
function ShareBar(props: { label: string; part: number; total: number; color: string }) {
  let percent = 0
  if (props.total > 0) {
    percent = Math.round((props.part / props.total) * 100)
  }

  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted-foreground">{props.label}</span>
        <span className="font-medium tabular-nums">PKR {formatMoney(props.part)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: percent + '%', background: props.color }} />
      </div>
    </div>
  )
}

// The down payment analysis of the approved car loans. The same chart is used
// by the organization (every employee) and by an employee (only their own),
// because the page just passes a different list.
export function DownPaymentAnalytics(props: { requests: LoanRequest[] }) {
  // Only the approved car loans have a down payment.
  let totalDownPayment = 0
  let paidAmount = 0
  let pendingAmount = 0
  let companyShare = 0
  let employeeShare = 0
  let pendingCount = 0
  let paidCount = 0

  for (const request of props.requests) {
    if (request.downPaymentStatus === 'none') {
      continue
    }

    totalDownPayment = totalDownPayment + request.downPayment
    companyShare = companyShare + request.companyDownPayment
    employeeShare = employeeShare + request.employeeDownPayment

    if (request.downPaymentStatus === 'paid') {
      paidAmount = paidAmount + request.downPayment
      paidCount = paidCount + 1
    } else {
      pendingAmount = pendingAmount + request.downPayment
      pendingCount = pendingCount + 1
    }
  }

  let paidPercent = 0
  if (totalDownPayment > 0) {
    paidPercent = Math.round((paidAmount / totalDownPayment) * 100)
  }

  return (
    <div className="mb-4 flex flex-col gap-6 rounded-2xl border border-border/70 bg-card p-5 sm:flex-row sm:items-center">
      <BenefitRing
        usedAmount={paidAmount}
        leftAmount={pendingAmount}
        usedColor="#10b981"
        leftColor="#f59e0b"
        centerValue={paidPercent + '%'}
        centerLabel="paid"
      />

      <div className="flex flex-1 flex-col gap-3">
        <div>
          <p className="text-sm font-semibold">Down payment analysis</p>
          <p className="text-xs text-muted-foreground">
            PKR {formatMoney(totalDownPayment)} in total · {paidCount} paid · {pendingCount} pending
          </p>
        </div>

        <ShareBar label="Paid" part={paidAmount} total={totalDownPayment} color="#10b981" />
        <ShareBar label="Pending" part={pendingAmount} total={totalDownPayment} color="#f59e0b" />
        <ShareBar label="Company share" part={companyShare} total={totalDownPayment} color="#6366f1" />
        <ShareBar label="Employee share" part={employeeShare} total={totalDownPayment} color="#0ea5e9" />
      </div>
    </div>
  )
}

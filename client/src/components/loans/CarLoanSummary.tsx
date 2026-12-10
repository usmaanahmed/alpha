import { Building2, CalendarClock, User } from 'lucide-react'
import { formatMoney } from '@/types/salary.types'
import { CAR_LOAN_MONTHS } from '@/types/loanRequest.types'
import type { CarLoanSplit } from '@/types/loanRequest.types'

// One card: a total on top, and under it the 50% of the company and the 50%
// of the employee.
function SplitCard(props: {
  title: string
  icon: React.ReactNode
  total: number
  companyPart: number
  employeePart: number
  employeeLabel: string
}) {
  return (
    <div className="rounded-xl border bg-muted/40 p-4">
      <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {props.icon} {props.title}
      </p>
      <p className="mb-3 text-2xl font-bold">PKR {formatMoney(props.total)}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-emerald-500/10 p-3">
          <p className="flex items-center gap-1 text-xs text-emerald-600">
            <Building2 className="h-3.5 w-3.5" /> Company pays 50%
          </p>
          <p className="font-semibold">PKR {formatMoney(props.companyPart)}</p>
        </div>
        <div className="rounded-lg bg-primary/10 p-3">
          <p className="flex items-center gap-1 text-xs text-primary">
            <User className="h-3.5 w-3.5" /> {props.employeeLabel} pays 50%
          </p>
          <p className="font-semibold">PKR {formatMoney(props.employeePart)}</p>
        </div>
      </div>
    </div>
  )
}

// The car loan summary shown under the car price: the down payment and the
// monthly installment, each split 50 / 50 between the company and the employee.
export function CarLoanSummary(props: {
  split: CarLoanSplit
  employeeLabel: string
  // How much of the car price is the down payment.
  downPaymentPercent: number
}) {
  const split = props.split

  return (
    <div className="flex flex-col gap-3">
      <SplitCard
        title={'Down payment (' + props.downPaymentPercent + '% of the price)'}
        icon={null}
        total={split.downPayment}
        companyPart={split.companyDownPayment}
        employeePart={split.employeeDownPayment}
        employeeLabel={props.employeeLabel}
      />
      <SplitCard
        title={'Monthly installment (' + CAR_LOAN_MONTHS + ' months)'}
        icon={<CalendarClock className="h-3.5 w-3.5" />}
        total={split.employeeMonthly + split.companyMonthly}
        companyPart={split.companyMonthly}
        employeePart={split.employeeMonthly}
        employeeLabel={props.employeeLabel}
      />
    </div>
  )
}

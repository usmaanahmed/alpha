import type { DownPaymentStatus } from '@/types/loanRequest.types'

// The small coloured word of a car loan down payment: Pending or Paid.
export function DownPaymentStatusBadge(props: { status: DownPaymentStatus }) {
  if (props.status === 'none') {
    return <span className="text-xs text-muted-foreground">-</span>
  }

  let label = 'Pending'
  let colors = 'bg-amber-500/10 text-amber-700 dark:text-amber-400'

  if (props.status === 'paid') {
    label = 'Paid'
    colors = 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
  }

  return (
    <span className={'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ' + colors}>
      {label}
    </span>
  )
}

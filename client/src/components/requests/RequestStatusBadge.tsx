import type { RequestStatus } from '@/types/request.types'

// The small coloured word of a request: Pending, Approved or Rejected.
export function RequestStatusBadge(props: { status: RequestStatus }) {
  let label = 'Pending'
  let colors = 'bg-amber-500/10 text-amber-700 dark:text-amber-400'

  if (props.status === 'approved') {
    label = 'Approved'
    colors = 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
  }

  if (props.status === 'rejected') {
    label = 'Rejected'
    colors = 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
  }

  return (
    <span className={'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ' + colors}>
      {label}
    </span>
  )
}

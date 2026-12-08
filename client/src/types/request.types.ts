// The status a loan request or a medical request can have.
export type RequestStatus = 'pending' | 'approved' | 'rejected'

export const REQUEST_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

// "12 Dec 2026, 3:45 PM", for the moment a request was sent or answered.
export function formatRequestDateTime(value: string | null) {
  if (!value) {
    return '-'
  }

  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

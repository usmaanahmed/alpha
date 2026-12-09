import type { RequestStatus } from "@/types/request.types";

const STATUS_STYLES: Record<RequestStatus, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  approved:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400",
};

// One small coloured word: "Pending", "Approved" or "Rejected".
export function StatusBadge(props: { status: RequestStatus }) {
  const label = props.status.charAt(0).toUpperCase() + props.status.slice(1);

  return (
    <span
      className={
        "rounded-full px-2 py-0.5 text-xs font-medium " + STATUS_STYLES[props.status]
      }
    >
      {label}
    </span>
  );
}

// The three counts of the requests of a person: how many are waiting, approved
// and rejected.
export function RequestStatusChips(props: { statuses: RequestStatus[] }) {
  const counts = { pending: 0, approved: 0, rejected: 0 };

  for (const status of props.statuses) {
    counts[status] = counts[status] + 1;
  }

  const order: RequestStatus[] = ["pending", "approved", "rejected"];

  return (
    <div className="flex flex-wrap gap-2">
      {order.map((status) => (
        <span
          key={status}
          className={
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium " +
            STATUS_STYLES[status]
          }
        >
          <span className="font-bold tabular-nums">{counts[status]}</span>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      ))}
    </div>
  );
}

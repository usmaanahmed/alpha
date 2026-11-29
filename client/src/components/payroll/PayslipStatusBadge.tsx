import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PayslipStatus } from "@/types/payroll.types";

// "Draft" in amber (can still change), "Paid" in green (final).
export function PayslipStatusBadge(props: { status: PayslipStatus }) {
  const isPaid = props.status === "paid";

  return (
    <Badge
      variant="outline"
      className={cn(
        isPaid
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      )}
    >
      {isPaid ? "Paid" : "Draft"}
    </Badge>
  );
}

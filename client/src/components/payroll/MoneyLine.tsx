import { cn } from "@/lib/utils";
import { formatMoney } from "@/types/salary.types";

// One "label ........ amount" line of a salary or a payslip.
//
// sign puts a "+" or "-" in front of the amount, so it is clear what is added
// and what is taken away. strong is for the totals (gross, net).
export function MoneyLine(props: {
  label: string;
  amount: number;
  note?: string;
  sign?: "+" | "-";
  strong?: boolean;
}) {
  let signText = "";

  if (props.sign) {
    signText = props.sign + " ";
  }

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 py-1 text-sm",
        props.strong ? "border-t pt-2 font-semibold" : ""
      )}
    >
      <div className="min-w-0">
        <p className={props.strong ? "" : "text-muted-foreground"}>{props.label}</p>
        {props.note ? (
          <p className="text-xs text-muted-foreground">{props.note}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "shrink-0 tabular-nums",
          props.sign === "-" ? "text-destructive" : ""
        )}
      >
        {signText}
        {formatMoney(props.amount)}
      </span>
    </div>
  );
}

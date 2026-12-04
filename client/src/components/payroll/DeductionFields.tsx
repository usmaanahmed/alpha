import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/types/salary.types";
import { DEDUCTION_LINES, deductionAmount } from "@/types/payroll.types";
import type {
  DeductionKey,
  DeductionMode,
  SalaryDeductions,
} from "@/types/payroll.types";

// The four deduction lines (loan, meal, leave, tax). For each one the user
// picks "%" (a share of the gross salary) or "PKR" (an exact amount), then
// writes the number. The PKR it really takes is shown on the right.
//
// It is a controlled component: the parent form keeps the values and gets
// the new ones through onChange. That way the salary form and the payslip
// form can both use it.
export function DeductionFields(props: {
  value: SalaryDeductions;
  grossSalary: number;
  onChange: (next: SalaryDeductions) => void;
  // One message per line, from the zod check of the parent form.
  errors?: { loan?: string; meal?: string; leave?: string; tax?: string };
  // Only the payslip form sends this. The loan line is then an exact PKR
  // amount that starts as the installment due, and can be lowered when the
  // employee pays less this month.
  loanDue?: number;
}) {
  // Make a copy with one line changed, and hand it to the parent.
  function changeLine(key: DeductionKey, mode: DeductionMode, value: number) {
    const next: SalaryDeductions = {
      loan: props.value.loan,
      meal: props.value.meal,
      leave: props.value.leave,
      tax: props.value.tax,
    };

    next[key] = { mode: mode, value: value };
    props.onChange(next);
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border p-3">
      <div>
        <p className="text-sm font-semibold">Deductions</p>
        <p className="text-xs text-muted-foreground">
          Choose % (of the gross salary) or an exact PKR amount for each line.
          Write 0 for none.
        </p>
      </div>

      {DEDUCTION_LINES.map((line) => {
        const setting = props.value[line.key];
        const amount = deductionAmount(setting, props.grossSalary);
        let error = "";

        if (props.errors && props.errors[line.key]) {
          error = props.errors[line.key] || "";
        }

        // The loan line of a payslip has no % choice: it is always PKR.
        const isPayslipLoan = line.key === "loan" && props.loanDue !== undefined;

        return (
          <div key={line.key} className="flex flex-col gap-1">
            <div className="grid grid-cols-[auto_1fr] items-center gap-2 sm:grid-cols-[150px_auto_1fr_auto]">
              <Label htmlFor={"deduction-" + line.key} className="col-span-2 sm:col-span-1">
                {line.label}
              </Label>

              {/* The two small buttons that choose % or PKR. */}
              <div className={cn("flex overflow-hidden rounded-md border", isPayslipLoan && "hidden")}>
                <button
                  type="button"
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium",
                    setting.mode === "percent"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                  onClick={() => changeLine(line.key, "percent", setting.value)}
                >
                  %
                </button>
                <button
                  type="button"
                  className={cn(
                    "border-l px-2.5 py-1 text-xs font-medium",
                    setting.mode === "amount"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                  onClick={() => changeLine(line.key, "amount", setting.value)}
                >
                  PKR
                </button>
              </div>

              <Input
                id={"deduction-" + line.key}
                type="number"
                step="0.01"
                min="0"
                className="h-8"
                value={isNaN(setting.value) ? "" : setting.value}
                onChange={(event) =>
                  changeLine(line.key, setting.mode, event.target.valueAsNumber)
                }
              />

              <span className="col-span-2 text-right text-sm tabular-nums text-muted-foreground sm:col-span-1 sm:min-w-28">
                - {formatMoney(amount)}
              </span>
            </div>

            {isPayslipLoan ? (
              <p className="text-xs text-muted-foreground">
                Installment due this month: {formatMoney(props.loanDue || 0)}. Change it
                only when the employee pays a different amount; the difference moves to
                the last installment.
              </p>
            ) : null}

            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

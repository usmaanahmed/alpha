import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { useCollectInstallment } from "@/hooks/useLoans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/types/salary.types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MoneyLine } from "@/components/payroll/MoneyLine";
import { monthLabel } from "@/types/payroll.types";
import type { CollectableMonth, PendingLoan } from "@/types/loan.types";

// The "Loan Collection" window of one loan.
//
// The month being collected is the one chosen at the top of the Pending
// Installments page (the current month at the start). The server checks it again.
//
// loan is null while the window is closed.
export function LoanCollectionDialog(props: {
  loan: PendingLoan | null;
  // The month chosen on the page.
  month: CollectableMonth | null;
  onClose: () => void;
}) {
  // The amount typed in the box, or null while the box still shows the
  // monthly installment.
  const [chosenAmount, setChosenAmount] = useState<string | null>(null);

  const loan = props.loan;
  const collectInstallment = useCollectInstallment();

  function closeDialog() {
    setChosenAmount(null);
    props.onClose();
  }


  // The amount box. It shows the monthly installment until the admin types
  // another amount.
  let amountText = "";
  let amount = 0;
  let amountError = "";
  let difference = 0;
  let newLastInstallment = 0;
  let isLastInstallment = false;

  if (loan) {
    isLastInstallment = loan.installmentsLeft <= 1;
    amountText =
      chosenAmount === null ? String(loan.installmentToCollect) : chosenAmount;
    amount = Number(amountText);

    if (amountText === "" || isNaN(amount) || amount <= 0) {
      amountError = "The amount must be greater than 0";
    } else if (amount > loan.remainingAmount) {
      amountError =
        "The amount cannot be more than the remaining loan of PKR " +
        formatMoney(loan.remainingAmount);
    }

    // How far the amount is from the installment: bigger than 0 means the
    // employee pays less this month.
    difference = Math.round((loan.installmentToCollect - amount) * 100) / 100;

    // The installments between this one and the last stay as they are, so
    // the last installment takes whatever is left of the loan.
    const middleInstallments = Math.max(loan.installmentsLeft - 2, 0);
    const left =
      loan.remainingAmount - amount - middleInstallments * loan.monthlyInstallment;
    newLastInstallment = Math.max(Math.round(left * 100) / 100, 0);
  }

  // Save the installment of the chosen month with the amount in the box. The
  // server checks the month and the amount again.
  function collect() {
    if (!loan) {
      return;
    }

    const chosenMonth = props.month;

    if (!chosenMonth) {
      return;
    }

    collectInstallment.mutate(
      {
        loanId: loan._id,
        year: chosenMonth.year,
        month: chosenMonth.month,
        amount: amount,
      },
      { onSuccess: () => closeDialog() }
    );
  }

  return (
    <Dialog open={loan !== null} onOpenChange={closeDialog}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Loan Collection</DialogTitle>
          <DialogDescription>
            {loan && loan.employee ? loan.employee.name : "Employee removed"}
          </DialogDescription>
        </DialogHeader>

        {loan ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-md border p-3">
              <MoneyLine label="Total loan" amount={loan.totalLoan} />
              <MoneyLine label="Loan paid" amount={loan.loanPaid} />
              <MoneyLine label="Remaining amount" amount={loan.remainingAmount} strong />
            </div>

            {/* The month is chosen on the page, not here. */}
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">Installment month</p>
              <p className="text-sm text-muted-foreground">
                {props.month ? monthLabel(props.month.year, props.month.month) : "-"}
              </p>
            </div>

            {/* The amount the employee pays this month. It starts as the
                monthly installment and can be changed. */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="collect-amount">Amount to collect (PKR)</Label>
              <div className="flex gap-2">
                <Input
                  id="collect-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountText}
                  readOnly={isLastInstallment}
                  onChange={(event) => setChosenAmount(event.target.value)}
                />

                {/* Brings the monthly installment back into the box. It is
                    shown only after the admin changed the amount. */}
                {chosenAmount !== null && !isLastInstallment ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setChosenAmount(null)}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </Button>
                ) : null}
              </div>

              {amountError ? (
                <p className="text-sm text-destructive">{amountError}</p>
              ) : null}

              {isLastInstallment ? (
                <p className="text-xs text-muted-foreground">
                  This is the last installment, so it is the full remaining
                  amount.
                </p>
              ) : null}

              {/* A different amount: say what is left for this month and
                  what happens to the last installment. */}
              {amountError === "" && !isLastInstallment && difference > 0 ? (
                <div className="rounded-md border border-dashed p-3 text-sm">
                  <p>
                    Remaining for this month:{" "}
                    <span className="font-semibold">PKR {formatMoney(difference)}</span>
                  </p>
                  <p className="text-muted-foreground">
                    It is added to the last installment (month{" "}
                    {loan.installmentMonths}), which becomes{" "}
                    <span className="font-semibold text-foreground">
                      PKR {formatMoney(newLastInstallment)}
                    </span>
                    .
                  </p>
                </div>
              ) : null}

              {amountError === "" && !isLastInstallment && difference < 0 ? (
                <div className="rounded-md border border-dashed p-3 text-sm">
                  <p>
                    Extra paid this month:{" "}
                    <span className="font-semibold">PKR {formatMoney(-difference)}</span>
                  </p>
                  <p className="text-muted-foreground">
                    It is taken off the last installment (month{" "}
                    {loan.installmentMonths}), which becomes{" "}
                    <span className="font-semibold text-foreground">
                      PKR {formatMoney(newLastInstallment)}
                    </span>
                    .
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            disabled={
              !props.month ||
              amountError !== "" ||
              collectInstallment.isPending
            }
            onClick={collect}
          >
            {collectInstallment.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Collect
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

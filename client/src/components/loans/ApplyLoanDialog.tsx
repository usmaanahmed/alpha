import { useState } from "react";
import { CalendarClock, Loader2, RotateCcw, User } from "lucide-react";
import { CarLoanSummary } from "@/components/loans/CarLoanSummary";
import { CAR_DOWN_PAYMENT_PERCENT, CAR_LOAN_MONTHS, splitCarLoan } from "@/types/loanRequest.types";
import { useCreateLoan } from "@/hooks/useLoans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatMoney } from "@/types/salary.types";
import { monthLabel } from "@/types/payroll.types";
import { listLoanMonths } from "@/types/loan.types";
import type { LoanEmployee } from "@/types/loan.types";

// "2026-11" is the text a month is kept as.
function monthKey(year: number, month: number) {
  return year + "-" + month;
}

// The "Apply Loan" window of one employee.
//
// The person types the loan amount, and the monthly installment is shown
// under it (read only). The installment is the amount shared equally over
// the months the server told us.
//
// For a loan from before this software the person also chooses the day the
// loan was taken, then clicks every month in which a payment was made. Each
// clicked month gets a box that starts with the monthly installment and can
// be changed.
//
// employee is null while the window is closed.
export function ApplyLoanDialog(props: {
  employee: LoanEmployee | null;
  installmentMonths: number;
  onClose: () => void;
}) {
  // The box gives us text, so we keep the text and turn it into a number
  // only when we need to count with it.
  const [amountText, setAmountText] = useState("");

  // "normal" or "car". Only a Manager can have a car loan.
  const [loanType, setLoanType] = useState<"normal" | "car">("normal");

  // A loan from before this software: the day it was taken ...
  const [isPreviousLoan, setIsPreviousLoan] = useState(false);
  const [loanDate, setLoanDate] = useState("");

  // ... and the months that were paid. A month is in this list when it is
  // clicked. null means "the box still shows the monthly installment", a text
  // means "the person typed another amount".
  const [paidMonths, setPaidMonths] = useState<Record<string, string | null>>({});

  const employee = props.employee;
  const createLoan = useCreateLoan();

  // Today as "2026-11-30", the latest day a loan can have been taken.
  const today = new Date().toLocaleDateString("en-CA");

  function closeDialog() {
    setAmountText("");
    setLoanType("normal");
    setIsPreviousLoan(false);
    setLoanDate("");
    setPaidMonths({});
    props.onClose();
  }

  // The amount must be bigger than 0, and not bigger than the limit of this
  // employee. An empty box is not an error yet, we just show nothing.
  const amount = Number(amountText);
  const isCar = loanType === "car";
  let errorMessage = "";

  if (amountText !== "" && employee) {
    if (isNaN(amount) || amount <= 0) {
      errorMessage = isCar
        ? "The car price must be greater than 0"
        : "The loan amount must be greater than 0";
    } else if (!isCar && amount > employee.maxLoanAmount) {
      errorMessage = employee.limitMessage;
    }
  }

  // Only a correct amount gets an installment.
  let installment: number | null = null;

  if (amountText !== "" && errorMessage === "") {
    installment = Math.round((amount / props.installmentMonths) * 100) / 100;
  }

  // A car loan: the car price is shared 50% / 50% between the company and the
  // employee. The down payment is a fixed part of the price (same numbers as
  // the server), and the employee's half is paid in 60 months.
  let carSplit = null;

  if (isCar && amountText !== "" && errorMessage === "") {
    const downPayment = Math.round(amount * CAR_DOWN_PAYMENT_PERCENT) / 100;
    carSplit = splitCarLoan(amount, downPayment, CAR_LOAN_MONTHS);
  }

  // Choose "Loan" or "Car Loan". A car loan is never a previous loan.
  function chooseLoanType(type: "normal" | "car") {
    setLoanType(type);

    if (type === "car") {
      setIsPreviousLoan(false);
      setLoanDate("");
      setPaidMonths({});
    }
  }

  // The months of the loan, from the loan day up to the current month.
  const loanMonths =
    isPreviousLoan && loanDate !== "" ? listLoanMonths(loanDate, props.installmentMonths) : [];

  // The payments of the clicked months. A month that is not in loanMonths any
  // more (the loan day was changed) is simply left out.
  const payments: { year: number; month: number; amount: number }[] = [];

  for (const item of loanMonths) {
    const key = monthKey(item.year, item.month);

    if (paidMonths[key] === undefined) {
      continue;
    }

    const typedText = paidMonths[key];
    let paymentAmount = installment === null ? 0 : installment;

    if (typedText !== null) {
      paymentAmount = Number(typedText);
    }

    payments.push({ year: item.year, month: item.month, amount: paymentAmount });
  }

  let totalPaid = 0;
  let hasBadPayment = false;

  for (const payment of payments) {
    totalPaid = totalPaid + payment.amount;

    if (isNaN(payment.amount) || payment.amount <= 0) {
      hasBadPayment = true;
    }
  }

  totalPaid = Math.round(totalPaid * 100) / 100;

  // Why the previous loan cannot be saved yet, in one sentence.
  let previousError = "";

  if (isPreviousLoan) {
    if (hasBadPayment) {
      previousError = "Every payment must be greater than 0";
    } else if (payments.length > props.installmentMonths - 1) {
      previousError = "A previous loan can have at most " + (props.installmentMonths - 1) + " payments";
    } else if (installment !== null && totalPaid >= amount) {
      previousError = "The payments must be less than the loan amount";
    }
  }

  const isPreviousLoanReady = !isPreviousLoan || (loanDate !== "" && previousError === "");

  // Click a month: add it with the monthly installment, or take it away.
  function toggleMonth(key: string) {
    const next = { ...paidMonths };

    if (next[key] === undefined) {
      next[key] = null;
    } else {
      delete next[key];
    }

    setPaidMonths(next);
  }

  // Change the amount of one clicked month. null brings the installment back.
  function changePayment(key: string, text: string | null) {
    setPaidMonths({ ...paidMonths, [key]: text });
  }

  // Save the loan. The server checks the limit and the payments again.
  function submitLoan() {
    if (!employee || installment === null || !isPreviousLoanReady) {
      return;
    }

    if (isCar) {
      createLoan.mutate(
        { employeeId: employee._id, amount: amount, loanType: "car" },
        { onSuccess: () => closeDialog() }
      );
      return;
    }

    if (isPreviousLoan) {
      createLoan.mutate(
        {
          employeeId: employee._id,
          amount: amount,
          loanDate: loanDate,
          payments: payments,
        },
        { onSuccess: () => closeDialog() }
      );
      return;
    }

    createLoan.mutate(
      { employeeId: employee._id, amount: amount },
      { onSuccess: () => closeDialog() }
    );
  }

  return (
    <Dialog open={employee !== null} onOpenChange={closeDialog}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply Loan</DialogTitle>
          <DialogDescription>
            {employee
              ? isCar
                ? employee.name + " is a Manager, so a car loan is available"
                : employee.name +
                  " can apply for up to PKR " +
                  formatMoney(employee.maxLoanAmount)
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Who the loan is for. */}
          {employee ? (
            <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{employee.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {employee.designation || employee.roleName || employee.email}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Limit</p>
                <p className="text-sm font-semibold">PKR {formatMoney(employee.maxLoanAmount)}</p>
              </div>
            </div>
          ) : null}

          {/* Only a manager has the second choice. */}
          {employee && employee.canApplyCarLoan ? (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={isCar ? "outline" : "default"}
                onClick={() => chooseLoanType("normal")}
              >
                Loan
              </Button>
              <Button
                type="button"
                size="sm"
                variant={isCar ? "default" : "outline"}
                onClick={() => chooseLoanType("car")}
              >
                Car Loan
              </Button>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-amount">
              {isCar ? "Car Price (PKR)" : "Loan Amount To Apply (PKR)"}
            </Label>
            <Input
              id="loan-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
            />
            {errorMessage ? (
              <p className="text-sm text-destructive">{errorMessage}</p>
            ) : null}
          </div>

          {/* The car loan summary: down payment and monthly, split 50 / 50. */}
          {carSplit && employee ? (
            <CarLoanSummary
              split={carSplit}
              employeeLabel={employee.name}
              downPaymentPercent={CAR_DOWN_PAYMENT_PERCENT}
            />
          ) : null}

          {/* A loan from before this software was started (not for a car loan). */}
          {!isCar ? (
          <div className="flex items-center justify-between gap-3 rounded-md border p-3">
            <div>
              <Label htmlFor="loan-previous">This is a previous loan</Label>
              <p className="text-xs text-muted-foreground">
                Turn it on to enter a loan that was taken before this software.
              </p>
            </div>
            <Switch
              id="loan-previous"
              checked={isPreviousLoan}
              onCheckedChange={setIsPreviousLoan}
            />
          </div>
          ) : null}

          {isPreviousLoan ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="loan-date">Loan Taken On</Label>
                <Input
                  id="loan-date"
                  type="date"
                  max={today}
                  value={loanDate}
                  onChange={(event) => setLoanDate(event.target.value)}
                />
              </div>

              {loanDate !== "" ? (
                <div className="flex flex-col gap-2">
                  <Label>Months Paid</Label>
                  <p className="text-xs text-muted-foreground">
                    Click every month in which a payment was made.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {loanMonths.map((item) => {
                      const key = monthKey(item.year, item.month);

                      return (
                        <Button
                          key={key}
                          type="button"
                          size="sm"
                          variant={paidMonths[key] === undefined ? "outline" : "default"}
                          onClick={() => toggleMonth(key)}
                        >
                          {monthLabel(item.year, item.month)}
                        </Button>
                      );
                    })}
                  </div>

                  {/* One box for every clicked month. It starts with the
                      monthly installment and can be changed. */}
                  {loanMonths.map((item) => {
                    const key = monthKey(item.year, item.month);
                    const typedText = paidMonths[key];

                    if (typedText === undefined) {
                      return null;
                    }

                    const shownText =
                      typedText !== null
                        ? typedText
                        : installment === null
                          ? ""
                          : String(installment);

                    return (
                      <div key={key} className="flex items-center gap-2">
                        <span className="w-32 shrink-0 text-sm">
                          {monthLabel(item.year, item.month)}
                        </span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          className="h-8"
                          value={shownText}
                          onChange={(event) => changePayment(key, event.target.value)}
                        />
                        {typedText !== null ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            title="Back to the monthly installment"
                            onClick={() => changePayment(key, null)}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>
                    );
                  })}

                  {previousError ? (
                    <p className="text-sm text-destructive">{previousError}</p>
                  ) : null}

                  {payments.length > 0 && installment !== null ? (
                    <div className="rounded-md border border-dashed p-3 text-sm">
                      <p>
                        Total paid:{" "}
                        <span className="font-semibold">PKR {formatMoney(totalPaid)}</span>
                      </p>
                      <p>
                        Remaining:{" "}
                        <span className="font-semibold">
                          PKR {formatMoney(Math.max(amount - totalPaid, 0))}
                        </span>
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* The installment is only shown as text, it is not an input. */}
          {!isCar ? (
            <div className="rounded-xl border bg-muted/40 p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" /> Monthly Installment (
                {props.installmentMonths} months)
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {installment === null ? "-" : "PKR " + formatMoney(installment)}
              </p>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          {/* Only a correct amount can be submitted. */}
          <Button
            type="button"
            disabled={
              installment === null || !isPreviousLoanReady || createLoan.isPending
            }
            onClick={submitLoan}
          >
            {createLoan.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

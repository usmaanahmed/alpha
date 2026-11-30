import { HandCoins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useEmployeeLoans } from "@/hooks/useLoans";
import { formatMoney, formatSalaryDate } from "@/types/salary.types";
import { formatLoanMonth } from "@/types/loan.types";
import type { LoanHistoryItem } from "@/types/loan.types";

// One small number box of the summary row at the top of the section.
function SummaryBox(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/40 px-4 py-3">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{props.value}</p>
    </div>
  );
}

// The green "Completed" or the blue "Running" label of one loan.
function LoanStatusBadge(props: { status: "active" | "completed" }) {
  if (props.status === "completed") {
    return (
      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
        Completed
      </Badge>
    );
  }

  return (
    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Running</Badge>
  );
}

// One loan: its numbers on top and, under them, every payment that was made
// (which month it was for, how much, and the day it was collected).
function LoanCard(props: { loan: LoanHistoryItem; number: number }) {
  const loan = props.loan;

  // How much of the loan is paid, as a percentage for the progress bar.
  let percentPaid = 0;

  if (loan.totalLoan > 0) {
    percentPaid = Math.min(100, Math.round((loan.loanPaid / loan.totalLoan) * 100));
  }

  return (
    <div className="rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">
            Loan #{props.number} · {formatMoney(loan.totalLoan)} PKR
          </p>
          <p className="text-xs text-muted-foreground">
            Taken on {formatSalaryDate(loan.loanDate)} ·{" "}
            {formatMoney(loan.monthlyInstallment)} per month for{" "}
            {loan.installmentMonths} months
          </p>
        </div>
        <LoanStatusBadge status={loan.status} />
      </div>

      {/* The progress bar of the loan. */}
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-emerald-500"
          style={{ width: percentPaid + "%" }}
        />
      </div>

      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Paid {formatMoney(loan.loanPaid)} ({percentPaid}%) ·{" "}
          {loan.installmentsPaid} paid / {loan.installmentsLeft} left
        </span>
        <span>
          Remaining {formatMoney(loan.remainingAmount)} ·{" "}
          {loan.status === "completed"
            ? "Completed in " + formatLoanMonth(loan.completedMonth)
            : "Ends " + formatLoanMonth(loan.expectedEnd)}
        </span>
      </div>

      {/* The payments of this loan. */}
      {loan.payments.length === 0 ? (
        <p className="mt-3 rounded-lg bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          No payment made yet.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1.5 pr-4 font-medium">Month</th>
                <th className="py-1.5 pr-4 text-right font-medium">Amount Paid</th>
                <th className="py-1.5 text-right font-medium">Collected On</th>
              </tr>
            </thead>
            <tbody>
              {loan.payments.map((payment) => (
                <tr key={payment.year + "-" + payment.month} className="border-t">
                  <td className="py-2 pr-4">
                    {formatLoanMonth({ year: payment.year, month: payment.month })}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {formatMoney(payment.amount)}
                  </td>
                  <td className="py-2 text-right">
                    {formatSalaryDate(payment.collectedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// The loans section of the employee profile. Only the organization admin
// sees it (the page decides that). It shows every loan the employee took,
// how many are running or completed, and the payments of each loan.
export function EmployeeLoansSection(props: { employeeId: string }) {
  const loansQuery = useEmployeeLoans(props.employeeId);
  const group = loansQuery.data;

  return (
    <Card className="gap-4 p-6">
      <div className="flex items-center gap-2">
        <HandCoins className="h-5 w-5 text-primary" />
        <p className="font-semibold">Loans</p>
      </div>

      {loansQuery.isLoading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading loans...</p>
      ) : !group || group.loans.length === 0 ? (
        <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
          This employee has not taken any loan.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <SummaryBox label="Loans Taken" value={String(group.loans.length)} />
            <SummaryBox label="Running" value={String(group.activeLoans)} />
            <SummaryBox label="Completed" value={String(group.completedLoans)} />
            <SummaryBox label="Total Loan" value={formatMoney(group.totalLoan)} />
            <SummaryBox label="Total Paid" value={formatMoney(group.loanPaid)} />
            <SummaryBox
              label="Remaining"
              value={formatMoney(group.remainingAmount)}
            />
          </div>

          {/* Newest loan first. The number counts from the oldest loan. */}
          <div className="flex flex-col gap-3">
            {group.loans.map((loan, index) => (
              <LoanCard
                key={loan._id}
                loan={loan}
                number={group.loans.length - index}
              />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

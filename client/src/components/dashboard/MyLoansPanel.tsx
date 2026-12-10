import { Link } from "react-router-dom";
import { HandCoins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMyLoans } from "@/hooks/useLoans";
import { useMyLoanRequests } from "@/hooks/useLoanRequests";
import { formatMoney } from "@/types/salary.types";
import { formatLoanMonth } from "@/types/loan.types";
import { formatRequestDateTime } from "@/types/request.types";
import { BenefitRing } from "./BenefitRing";
import { RequestStatusChips, StatusBadge } from "./RequestStatusChips";

// The loan tile of the employee dashboard. Every number comes from the server:
// the real loans (GET /api/loans/mine) and the loan requests
// (GET /api/loan-requests/mine).
export function MyLoansPanel() {
  const loansQuery = useMyLoans();
  const requestsQuery = useMyLoanRequests();

  const group = loansQuery.data || null;
  const loans = group ? group.loans : [];
  const requests = requestsQuery.data ? requestsQuery.data.requests : [];
  const rules = requestsQuery.data ? requestsQuery.data.rules : null;

  // Only the loans that are still being paid back.
  const activeLoans = loans.filter((loan) => loan.status === "active");

  // What the payslip takes every month for all the active loans together.
  let monthlyTotal = 0;
  for (const loan of activeLoans) {
    monthlyTotal = monthlyTotal + loan.monthlyInstallment;
  }

  const totalLoan = group ? group.totalLoan : 0;
  const loanPaid = group ? group.loanPaid : 0;
  const remaining = group ? group.remainingAmount : 0;

  // The percentage written in the middle of the ring.
  let paidPercent = 0;
  if (totalLoan > 0) {
    paidPercent = Math.round((loanPaid / totalLoan) * 100);
  }

  // The three newest requests (the server sends the newest first).
  const latestRequests = requests.slice(0, 3);

  const isLoading = loansQuery.isLoading || requestsQuery.isLoading;

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-lg shadow-black/5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-sky-100 p-2 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
            <HandCoins className="h-4 w-4" />
          </span>
          <h2 className="font-semibold">My Loans</h2>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/employee/my-loans">Open</Link>
        </Button>
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-5">
            <BenefitRing
              usedAmount={loanPaid}
              leftAmount={remaining}
              usedColor="#10b981"
              leftColor="#f59e0b"
              centerValue={paidPercent + "%"}
              centerLabel="repaid"
            />

            <div className="grid flex-1 grid-cols-2 gap-3 text-sm">
              <Figure label="Total borrowed" value={"PKR " + formatMoney(totalLoan)} />
              <Figure label="Paid back" value={"PKR " + formatMoney(loanPaid)} />
              <Figure label="Still to pay" value={"PKR " + formatMoney(remaining)} />
              <Figure
                label="Monthly installment"
                value={activeLoans.length > 0 ? "PKR " + formatMoney(monthlyTotal) : "-"}
              />
            </div>
          </div>

          {/* One progress bar for every loan that is still running. */}
          {activeLoans.length > 0 ? (
            <div className="flex flex-col gap-3">
              {activeLoans.map((loan) => {
                const percent = Math.round((loan.loanPaid / loan.totalLoan) * 100);

                return (
                  <div key={loan._id}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">
                        PKR {formatMoney(loan.totalLoan)}
                      </span>
                      <span className="text-muted-foreground">
                        {loan.installmentsPaid} of {loan.installmentMonths} paid · ends{" "}
                        {formatLoanMonth(loan.expectedEnd)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: percent + "%" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              {loans.length > 0
                ? "All your loans are fully paid."
                : "You have no loan right now."}
              {rules ? " You can ask for up to PKR " + formatMoney(rules.maxLoanAmount) + "." : ""}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground">My loan requests</p>
            <RequestStatusChips statuses={requests.map((request) => request.status)} />

          </div>

          {latestRequests.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground">Latest requests</p>
              {latestRequests.map((request) => (
                <div
                  key={request._id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium tabular-nums">PKR {formatMoney(request.amount)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatRequestDateTime(request.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Figure(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className="mt-0.5 font-semibold tabular-nums">{props.value}</p>
    </div>
  );
}

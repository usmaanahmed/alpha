import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { MonthPicker } from "@/components/common/MonthPicker";
import { PendingLoanTable } from "@/components/loans/PendingLoanTable";
import { LoanCollectionDialog } from "@/components/loans/LoanCollectionDialog";
import { usePendingLoans } from "@/hooks/useLoans";
import type { CollectableMonth, PendingLoan } from "@/types/loan.types";

// "2026-11" is the text a month is compared as.
function monthKey(year: number, month: number) {
  return year + "-" + month;
}

// The loans that still have an installment to collect.
export function PendingInstallmentsPage() {
  const loansQuery = usePendingLoans();
  const [loanToCollect, setLoanToCollect] = useState<PendingLoan | null>(null);

  // The month filter of the whole page. It starts as the current month.
  const now = new Date();
  const [chosenMonth, setChosenMonth] = useState<CollectableMonth>({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });
  const chosenKey = monthKey(chosenMonth.year, chosenMonth.month);

  const allLoans = loansQuery.data || [];

  // The chosen month applies to every record. Only the loans that can still
  // collect that month stay in the table.
  const loansOfMonth = allLoans.filter((loan) =>
    loan.collectableMonths.some(
      (item) => monthKey(item.year, item.month) === chosenKey
    )
  );

  return (
    <div>
      <PageHeader
        title="Pending Installments"
        description="The loans that still have an amount left to collect."
      />

      <PendingLoanTable
        monthPicker={
          <MonthPicker
            year={chosenMonth.year}
            month={chosenMonth.month}
            onChange={(year, month) => setChosenMonth({ year, month })}
          />
        }
        data={loansOfMonth}
        isLoading={loansQuery.isLoading}
        isFetching={loansQuery.isFetching}
        onCollect={setLoanToCollect}
      />

      <LoanCollectionDialog
        key={loanToCollect ? loanToCollect._id : "closed"}
        loan={loanToCollect}
        month={chosenMonth}
        onClose={() => setLoanToCollect(null)}
      />
    </div>
  );
}

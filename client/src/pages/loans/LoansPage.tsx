import { PageHeader } from "@/components/common/PageHeader";
import { LoanHistoryTable } from "@/components/loans/LoanHistoryTable";
import { useAllLoans } from "@/hooks/useLoans";

// All the loans, one row for each employee who took a loan.
export function LoansPage() {
  const loansQuery = useAllLoans();

  return (
    <div>
      <PageHeader
        title="Loans"
        description="Every employee who took a loan. Open a row to see all of their loans, what is paid, what is left and when each loan ends."
      />

      <LoanHistoryTable
        data={loansQuery.data || []}
        isLoading={loansQuery.isLoading}
        isFetching={loansQuery.isFetching}
      />
    </div>
  );
}

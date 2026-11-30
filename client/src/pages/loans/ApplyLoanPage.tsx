import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoanEmployeeTable } from "@/components/loans/LoanEmployeeTable";
import { ApplyLoanDialog } from "@/components/loans/ApplyLoanDialog";
import { useLoanEmployees } from "@/hooks/useLoans";
import type { LoanEmployee } from "@/types/loan.types";

// The "Apply Loan" page of the Loan Management group: every employee with
// the loan amount they can apply for.
export function ApplyLoanPage() {
  const loansQuery = useLoanEmployees();
  const [employeeToApply, setEmployeeToApply] = useState<LoanEmployee | null>(null);

  const employees = loansQuery.data ? loansQuery.data.employees : [];
  const installmentMonths = loansQuery.data ? loansQuery.data.installmentMonths : 12;

  return (
    <div>
      <PageHeader
        title="Apply Loan"
        description="Choose an employee to apply a loan for. The eligible amount depends on the role."
      />

      <LoanEmployeeTable
        data={employees}
        isLoading={loansQuery.isLoading}
        isFetching={loansQuery.isFetching}
        onApply={setEmployeeToApply}
      />

      <ApplyLoanDialog
        key={employeeToApply ? employeeToApply._id : "closed"}
        employee={employeeToApply}
        installmentMonths={installmentMonths}
        onClose={() => setEmployeeToApply(null)}
      />
    </div>
  );
}

import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { SalaryTable } from "@/components/salaries/SalaryTable";
import { SalaryDetailDialog } from "@/components/salaries/SalaryDetailDialog";
import { useSalaries, useDeleteSalary } from "@/hooks/useSalaries";
import { useAuth } from "@/context/AuthContext";
import { PERMISSIONS } from "@/lib/permissions";
import type { Salary } from "@/types/salary.types";

// The salary structures of the organization: one per employee, with the
// gross salary and the deductions. A salary is created and changed in the
// employee form (Employees page), so this page only shows and deletes them.
export function SalariesPage() {
  const { can } = useAuth();
  const salariesQuery = useSalaries();
  const deleteSalary = useDeleteSalary();

  // Only the id: the view dialog reads the salary itself, so it always shows
  // the fresh one.
  const [salaryIdToView, setSalaryIdToView] = useState<string | null>(null);
  const [salaryToDelete, setSalaryToDelete] = useState<Salary | null>(null);

  const salaries = salariesQuery.data || [];

  function confirmDelete() {
    if (!salaryToDelete) {
      return;
    }

    deleteSalary.mutate(salaryToDelete._id, {
      onSuccess: () => setSalaryToDelete(null),
    });
  }

  return (
    <div>
      <PageHeader
        title="Salaries"
        description="The gross salary and the deductions of every employee. The gross is split into basic 65%, house rent 25% and utilities 10%. Add or change a salary in the employee form."
      />

      <SalaryTable
        data={salaries}
        isLoading={salariesQuery.isLoading}
        isFetching={salariesQuery.isFetching}
        canDelete={can(PERMISSIONS.SALARIES_DELETE)}
        onView={(salary) => setSalaryIdToView(salary._id)}
        onDelete={setSalaryToDelete}
      />

      <SalaryDetailDialog
        salaryId={salaryIdToView}
        onClose={() => setSalaryIdToView(null)}
      />

      <ConfirmDialog
        isOpen={salaryToDelete !== null}
        title="Delete salary structure"
        description={
          "The salary structure of " +
          (salaryToDelete?.employee?.name || "this employee") +
          " will be removed. The employee keeps their job, and payslips already made stay as they are."
        }
        isPending={deleteSalary.isPending}
        onConfirm={confirmDelete}
        onClose={() => setSalaryToDelete(null)}
      />
    </div>
  );
}

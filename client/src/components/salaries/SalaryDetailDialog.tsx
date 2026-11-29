import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar } from "@/components/common/Avatar";
import { MoneyLine } from "@/components/payroll/MoneyLine";
import { useSalary, useSalarySettings } from "@/hooks/useSalaries";
import { formatSalaryDate } from "@/types/salary.types";
import { DEDUCTION_LINES, describeDeduction } from "@/types/payroll.types";
import type { Salary } from "@/types/salary.types";

// One "label: value" line for the small facts at the bottom.
function InfoRow(props: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-muted-foreground">{props.label}</span>
      <span className="text-right font-medium tabular-nums">{props.value}</span>
    </div>
  );
}

// The whole salary of one employee, line by line: the basic salary, the
// allowances, the gross, the deductions and the net.
//
// The page only hands over the ID, and this dialog reads the salary itself
// with GET /api/salaries/:id, so the details are always the fresh ones.
//
// canEdit hides the "Edit" button for somebody who may only read the salaries.
export function SalaryDetailDialog(props: {
  salaryId: string | null;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (salary: Salary) => void;
}) {
  // salaryId is null while the dialog is closed, and then no request is sent.
  const salaryQuery = useSalary(props.salaryId || "", props.salaryId !== null);
  // Only for the "45%" next to each allowance.
  const settingsQuery = useSalarySettings(props.salaryId !== null);

  if (!props.salaryId) {
    // The dialog is closed. We still return the Dialog so the close animation
    // can play, but with no content inside.
    return <Dialog open={false} onOpenChange={props.onClose} />;
  }

  const salary = salaryQuery.data;

  // The salary is still on its way, or it could not be read.
  if (!salary) {
    return (
      <Dialog open={true} onOpenChange={props.onClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Salary structure</DialogTitle>
            <DialogDescription>
              {salaryQuery.isLoading
                ? "Reading the salary..."
                : "This salary could not be read."}
            </DialogDescription>
          </DialogHeader>

          {salaryQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    );
  }

  const breakdown = salary.breakdown;
  const settings = settingsQuery.data;

  // "House rent (45%)" once the settings are here, "House rent" before.
  function withPercent(label: string, percent: number | undefined) {
    if (percent === undefined) {
      return label;
    }

    return label + " (" + percent + "% of basic)";
  }

  return (
    <Dialog open={true} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Avatar
              name={salary.employee?.name || "?"}
              photo={salary.employee?.photo || ""}
              size="sm"
            />
            {salary.employee?.name || "Employee removed"}
          </DialogTitle>
          <DialogDescription>
            Monthly salary in PKR
            {salary.employee?.designation
              ? " · " + salary.employee.designation
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* --- What the employee earns --- */}
          <div className="rounded-md border p-3">
            <MoneyLine label="Basic salary" amount={breakdown.basicSalary} />
            <MoneyLine
              label={withPercent("House rent", settings?.houseRentPercent)}
              amount={breakdown.houseRent}
              sign="+"
            />
            <MoneyLine
              label={withPercent("Utilities", settings?.utilitiesPercent)}
              amount={breakdown.utilities}
              sign="+"
            />
            <MoneyLine label="Gross salary" amount={breakdown.grossSalary} strong />
            <MoneyLine
              label={withPercent("Medical", settings?.medicalPercent)}
              amount={breakdown.medical}
              sign="+"
            />
          </div>

          {/* --- The deductions --- */}
          <div className="rounded-md border p-3">
            {DEDUCTION_LINES.map((line) => (
              <MoneyLine
                key={line.key}
                label={line.label}
                note={describeDeduction(salary.deductions[line.key])}
                amount={breakdown[line.key]}
                sign="-"
              />
            ))}
            <MoneyLine
              label="Net salary (a normal month)"
              note="The monthly payroll also takes the late arrivals and the half days, and adds the eid bonus in its month."
              amount={breakdown.netSalary}
              strong
            />
          </div>

          {props.canEdit ? (
            <div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => props.onEdit(salary)}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </div>
          ) : null}

          {/* --- The small facts --- */}
          <div className="rounded-md border p-3">
            <InfoRow label="Email" value={salary.employee?.email || "-"} />
            <InfoRow label="Created" value={formatSalaryDate(salary.createdAt)} />
            <InfoRow
              label="Last updated"
              value={formatSalaryDate(salary.updatedAt)}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

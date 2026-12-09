import { CheckCircle2, Loader2, Pencil } from "lucide-react";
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
import { PayslipStatusBadge } from "@/components/payroll/PayslipStatusBadge";
import { usePayslip } from "@/hooks/usePayroll";
import { formatMoney, formatSalaryDate } from "@/types/salary.types";
import {
  DEDUCTION_LINES,
  describeDeduction,
  monthLabel,
} from "@/types/payroll.types";
import type { Payslip } from "@/types/payroll.types";

// The whole payslip of one employee for one month, line by line, with the
// attendance that changed it.
//
// The page only hands over the ID, and the payslip is read fresh here.
export function PayslipDetailDialog(props: {
  payslipId: string | null;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (payslip: Payslip) => void;
  onMarkPaid: (payslip: Payslip) => void;
}) {
  const payslipQuery = usePayslip(props.payslipId || "", props.payslipId !== null);

  if (!props.payslipId) {
    return <Dialog open={false} onOpenChange={props.onClose} />;
  }

  const payslip = payslipQuery.data;

  if (!payslip) {
    return (
      <Dialog open={true} onOpenChange={props.onClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Payslip</DialogTitle>
            <DialogDescription>
              {payslipQuery.isLoading
                ? "Reading the payslip..."
                : "This payslip could not be read."}
            </DialogDescription>
          </DialogHeader>
          {payslipQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    );
  }

  const isDraft = payslip.status === "draft";

  // The sentence under the half day line, for example
  // "3 half days = 1.5 days: 1 from Annual Leave, 0.5 unpaid".
  let halfDayNote = "No half day this month";

  if (payslip.halfDays > 0) {
    const daysNeeded = payslip.halfDays * 0.5;
    let leaveName = payslip.leaveTypeName;

    if (!leaveName) {
      leaveName = "the annual leave";
    }

    halfDayNote =
      payslip.halfDays +
      " half days = " +
      daysNeeded +
      " days: " +
      payslip.leaveDaysTaken +
      " from " +
      leaveName +
      ", " +
      payslip.unpaidHalfDayDays +
      " from the salary";
  }

  return (
    <Dialog open={true} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Avatar
              name={payslip.employee?.name || "?"}
              photo={payslip.employee?.photo || ""}
              size="sm"
            />
            {payslip.employee?.name || "Employee removed"}
            <PayslipStatusBadge status={payslip.status} />
          </DialogTitle>
          <DialogDescription>
            Payslip of {monthLabel(payslip.year, payslip.month)}
            {payslip.employee?.designation ? " · " + payslip.employee.designation : ""}
            {payslip.paidAt ? " · paid on " + formatSalaryDate(payslip.paidAt) : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* --- Earnings --- */}
          <div className="rounded-md border p-3">
            <p className="mb-1 text-sm font-semibold">Earnings</p>
            <MoneyLine label="Basic salary (65%)" amount={payslip.basicSalary} />
            <MoneyLine
              label={"House rent (" + payslip.houseRentPercent + "%)"}
              amount={payslip.houseRent}
              sign="+"
            />
            <MoneyLine
              label={"Utilities (" + payslip.utilitiesPercent + "%)"}
              amount={payslip.utilities}
              sign="+"
            />
            <MoneyLine label="Gross salary" amount={payslip.grossSalary} strong />
            {payslip.includeEidBonus ? (
              <MoneyLine
                label={"Eid bonus (" + payslip.eidBonusPercent + "% of gross)"}
                amount={payslip.eidBonus}
                sign="+"
              />
            ) : null}
            {payslip.medicalClaim ? (
              <MoneyLine
                label="Medical claims"
                note="Approved medical claims of this month"
                amount={payslip.medicalClaim}
                sign="+"
              />
            ) : null}
          </div>

          {/* --- Deductions --- */}
          <div className="rounded-md border p-3">
            <p className="mb-1 text-sm font-semibold">Deductions</p>
            {DEDUCTION_LINES.map((line) => (
              <MoneyLine
                key={line.key}
                label={line.label}
                note={describeDeduction(payslip.deductions[line.key])}
                amount={payslip.deductions[line.key].amount}
                sign="-"
              />
            ))}
            <MoneyLine
              label="Late arrival"
              note={
                payslip.lateDays +
                " late days, " +
                payslip.lateDaysPerDayOff +
                " late days = 1 day off -> " +
                payslip.lateDayOffs +
                " day(s) x " +
                formatMoney(payslip.perDaySalary)
              }
              amount={payslip.lateDeduction}
              sign="-"
            />
            <MoneyLine
              label="Half days"
              note={halfDayNote}
              amount={payslip.halfDayDeduction}
              sign="-"
            />
            <MoneyLine
              label="Absent days"
              note={
                payslip.absentDays +
                " absent day(s) marked by the HR x " +
                formatMoney(payslip.perDaySalary)
              }
              amount={payslip.absentDeduction || 0}
              sign="-"
            />
            {(payslip.fines || []).map((fine, index) => (
              <MoneyLine
                key={index}
                label="Fine"
                note={fine.reason}
                amount={fine.amount}
                sign="-"
              />
            ))}
            <MoneyLine
              label="Total deductions"
              amount={payslip.totalDeductions}
              sign="-"
              strong
            />
          </div>

          {/* --- The result --- */}
          <div className="rounded-md border bg-muted/30 p-3">
            <MoneyLine
              label="Net salary"
              note="Gross + eid bonus + medical claims - total deductions"
              amount={payslip.netSalary}
              strong
            />
            <p className="pt-1 text-xs text-muted-foreground">
              One day of salary = gross / {payslip.daysInMonth} days ={" "}
              {formatMoney(payslip.perDaySalary)}. Absent days this month:{" "}
              {payslip.absentDays}.
            </p>
          </div>

          {props.canEdit && isDraft ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => props.onEdit(payslip)}>
                <Pencil className="h-4 w-4" />
                Edit deductions and fines
              </Button>
              <Button size="sm" onClick={() => props.onMarkPaid(payslip)}>
                <CheckCircle2 className="h-4 w-4" />
                Mark as paid
              </Button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

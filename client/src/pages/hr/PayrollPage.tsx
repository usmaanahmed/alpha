import { useState } from "react";
import { ChevronLeft, ChevronRight, Play, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PayslipTable } from "@/components/payroll/PayslipTable";
import { PayslipDetailDialog } from "@/components/payroll/PayslipDetailDialog";
import { PayslipEditDialog } from "@/components/payroll/PayslipEditDialog";
import { PayrollSettingsDialog } from "@/components/payroll/PayrollSettingsDialog";
import { GeneratePayrollDialog } from "@/components/payroll/GeneratePayrollDialog";
import {
  usePayslips,
  useMarkPayslipPaid,
  useMarkManyPayslipsPaid,
  useDeletePayslip,
} from "@/hooks/usePayroll";
import { useAuth } from "@/context/AuthContext";
import { PERMISSIONS } from "@/lib/permissions";
import { formatMoney } from "@/types/salary.types";
import { monthLabel } from "@/types/payroll.types";
import type { Payslip } from "@/types/payroll.types";

// The monthly payroll: choose a month, generate its payslips from the
// salaries and the attendance, check them, then mark them as paid.
export function PayrollPage() {
  const { can } = useAuth();

  // The month on the screen. It starts on the current month.
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  const payslipsQuery = usePayslips(year, month);
  const markPaid = useMarkPayslipPaid();
  const markManyPaid = useMarkManyPayslipsPaid();
  const deletePayslip = useDeletePayslip();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [payslipIdToView, setPayslipIdToView] = useState<string | null>(null);
  const [payslipToEdit, setPayslipToEdit] = useState<Payslip | null>(null);
  const [payslipToPay, setPayslipToPay] = useState<Payslip | null>(null);
  const [payslipsToPay, setPayslipsToPay] = useState<Payslip[]>([]);
  const [payslipToDelete, setPayslipToDelete] = useState<Payslip | null>(null);

  const payslips = payslipsQuery.data || [];

  // The month cannot go past the current one: it has no attendance yet.
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth() + 1;

  function goToPreviousMonth() {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function goToNextMonth() {
    if (isCurrentMonth) {
      return;
    }

    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  }

  // The totals of the month, written under the month switcher.
  let totalGross = 0;
  let totalNet = 0;
  let paidCount = 0;

  payslips.forEach((payslip) => {
    totalGross = totalGross + payslip.grossSalary;
    totalNet = totalNet + payslip.netSalary;

    if (payslip.status === "paid") {
      paidCount = paidCount + 1;
    }
  });

  function openEdit(payslip: Payslip) {
    // The detail dialog closes first, so the form is not opened behind it.
    setPayslipIdToView(null);
    setPayslipToEdit(payslip);
  }

  function openMarkPaid(payslip: Payslip) {
    setPayslipIdToView(null);
    setPayslipToPay(payslip);
  }

  function confirmMarkPaid() {
    if (!payslipToPay) {
      return;
    }

    markPaid.mutate(payslipToPay._id, { onSuccess: () => setPayslipToPay(null) });
  }

  function confirmMarkManyPaid() {
    const ids = payslipsToPay.map((payslip) => payslip._id);

    markManyPaid.mutate(ids, { onSuccess: () => setPayslipsToPay([]) });
  }

  function confirmDelete() {
    if (!payslipToDelete) {
      return;
    }

    deletePayslip.mutate(payslipToDelete._id, {
      onSuccess: () => setPayslipToDelete(null),
    });
  }

  return (
    <div>
      <PageHeader
        title="Payroll"
        description="Monthly payslips counted from the salaries and the attendance: late arrivals and half days included."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setIsSettingsOpen(true)}>
              <Settings className="h-4 w-4" />
              Settings
            </Button>
            {can(PERMISSIONS.PAYROLL_GENERATE) ? (
              <Button onClick={() => setIsGenerateOpen(true)}>
                <Play className="h-4 w-4" />
                Generate payroll
              </Button>
            ) : null}
          </div>
        }
      />

      {/* --- The month switcher and the totals --- */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPreviousMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <p className="min-w-36 text-center font-semibold">{monthLabel(year, month)}</p>
          <Button
            variant="outline"
            size="icon"
            onClick={goToNextMonth}
            disabled={isCurrentMonth}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {payslips.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            Gross{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {formatMoney(totalGross)}
            </span>{" "}
            · Net{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {formatMoney(totalNet)}
            </span>{" "}
            · Paid {paidCount} of {payslips.length}
          </p>
        ) : null}
      </div>

      <PayslipTable
        data={payslips}
        isLoading={payslipsQuery.isLoading}
        isFetching={payslipsQuery.isFetching}
        canEdit={can(PERMISSIONS.PAYROLL_EDIT)}
        canDelete={can(PERMISSIONS.PAYROLL_DELETE)}
        onView={(payslip) => setPayslipIdToView(payslip._id)}
        onEdit={openEdit}
        onMarkPaid={openMarkPaid}
        onMarkManyPaid={setPayslipsToPay}
        onDelete={setPayslipToDelete}
      />

      <PayrollSettingsDialog
        isOpen={isSettingsOpen}
        canEdit={can(PERMISSIONS.PAYROLL_SETTINGS)}
        onClose={() => setIsSettingsOpen(false)}
      />

      <GeneratePayrollDialog
        isOpen={isGenerateOpen}
        year={year}
        month={month}
        hasPayslips={payslips.length > 0}
        onClose={() => setIsGenerateOpen(false)}
      />

      <PayslipDetailDialog
        payslipId={payslipIdToView}
        canEdit={can(PERMISSIONS.PAYROLL_EDIT)}
        onClose={() => setPayslipIdToView(null)}
        onEdit={openEdit}
        onMarkPaid={openMarkPaid}
      />

      <PayslipEditDialog payslip={payslipToEdit} onClose={() => setPayslipToEdit(null)} />

      <ConfirmDialog
        isOpen={payslipToPay !== null}
        title="Mark payslip as paid"
        description={
          "The payslip of " +
          (payslipToPay?.employee?.name || "this employee") +
          " becomes final. It cannot be changed or deleted after this."
        }
        isPending={markPaid.isPending}
        onConfirm={confirmMarkPaid}
        onClose={() => setPayslipToPay(null)}
      />

      <ConfirmDialog
        isOpen={payslipsToPay.length > 0}
        title="Mark payslips as paid"
        description={
          payslipsToPay.length +
          " payslips become final. They cannot be changed or deleted after this."
        }
        isPending={markManyPaid.isPending}
        onConfirm={confirmMarkManyPaid}
        onClose={() => setPayslipsToPay([])}
      />

      <ConfirmDialog
        isOpen={payslipToDelete !== null}
        title="Delete payslip"
        description={
          "The draft payslip of " +
          (payslipToDelete?.employee?.name || "this employee") +
          " will be removed, and its half days go back to the annual leave."
        }
        isPending={deletePayslip.isPending}
        onConfirm={confirmDelete}
        onClose={() => setPayslipToDelete(null)}
      />
    </div>
  );
}

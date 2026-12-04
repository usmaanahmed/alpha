import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { DeductionFields } from "@/components/payroll/DeductionFields";
import { useUpdatePayslip } from "@/hooks/usePayroll";
import { payslipEditSchema } from "@/validators/payroll.schema";
import type { PayslipEditFormValues } from "@/validators/payroll.schema";
import { formatMoney } from "@/types/salary.types";
import { EMPTY_DEDUCTIONS, monthLabel } from "@/types/payroll.types";
import type { Payslip } from "@/types/payroll.types";

// Change the deductions and the eid bonus of ONE draft payslip, for example
// to write this month's leave deduction. The late arrival and half day lines
// stay as the attendance counted them. The server counts the net again.
export function PayslipEditDialog(props: {
  payslip: Payslip | null;
  onClose: () => void;
}) {
  const updatePayslip = useUpdatePayslip();

  const form = useForm<PayslipEditFormValues>({
    resolver: zodResolver(payslipEditSchema),
    defaultValues: { deductions: EMPTY_DEDUCTIONS, includeEidBonus: false },
  });

  // Fill the form from the payslip each time a new one is opened.
  useEffect(() => {
    if (!props.payslip) {
      return;
    }

    const saved = props.payslip.deductions;

    form.reset({
      deductions: {
        // The loan line is always an exact PKR amount.
        loan: { mode: "amount", value: saved.loan.amount },
        meal: { mode: saved.meal.mode, value: saved.meal.value },
        leave: { mode: saved.leave.mode, value: saved.leave.value },
        tax: { mode: saved.tax.mode, value: saved.tax.value },
      },
      includeEidBonus: props.payslip.includeEidBonus,
    });
  }, [props.payslip, form]);

  const deductions = form.watch("deductions");
  const includeEidBonus = form.watch("includeEidBonus");
  const deductionErrors = form.formState.errors.deductions;

  function onSubmit(values: PayslipEditFormValues) {
    if (!props.payslip) {
      return;
    }

    updatePayslip.mutate(
      { id: props.payslip._id, values: values },
      { onSuccess: () => props.onClose() }
    );
  }

  const payslip = props.payslip;

  return (
    <Dialog open={payslip !== null} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit payslip</DialogTitle>
          <DialogDescription>
            {payslip
              ? (payslip.employee?.name || "Employee") +
                " · " +
                monthLabel(payslip.year, payslip.month) +
                " · gross " +
                formatMoney(payslip.grossSalary)
              : ""}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <DeductionFields
            value={deductions}
            grossSalary={payslip ? payslip.grossSalary : 0}
            loanDue={payslip ? payslip.loanDue || 0 : 0}
            onChange={(next) =>
              form.setValue("deductions", next, { shouldValidate: true })
            }
            errors={{
              loan: deductionErrors?.loan?.value?.message,
              meal: deductionErrors?.meal?.value?.message,
              leave: deductionErrors?.leave?.value?.message,
              tax: deductionErrors?.tax?.value?.message,
            }}
          />

          <div className="flex items-center justify-between gap-4 rounded-md border p-3">
            <div>
              <Label htmlFor="payslip-eid">Include eid bonus</Label>
              <p className="text-xs text-muted-foreground">
                {payslip
                  ? payslip.eidBonusPercent + "% of the basic salary"
                  : ""}
              </p>
            </div>
            <Switch
              id="payslip-eid"
              checked={includeEidBonus}
              onCheckedChange={(checked) => form.setValue("includeEidBonus", checked)}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            The late arrival and half day deductions come from the attendance and
            do not change here. To count them again, generate the payroll again.
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={props.onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={updatePayslip.isPending}>
              {updatePayslip.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

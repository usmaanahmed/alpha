import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    defaultValues: {
      deductions: EMPTY_DEDUCTIONS,
      includeEidBonus: false,
      absentDeduction: 0,
      fines: [],
    },
  });

  // The list of fines: the form can add and remove rows.
  const fineRows = useFieldArray({ control: form.control, name: "fines" });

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
      absentDeduction: props.payslip.absentDeduction || 0,
      fines: props.payslip.fines || [],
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
                  ? payslip.eidBonusPercent + "% of the gross salary"
                  : ""}
              </p>
            </div>
            <Switch
              id="payslip-eid"
              checked={includeEidBonus}
              onCheckedChange={(checked) => form.setValue("includeEidBonus", checked)}
            />
          </div>

          {/* --- Absent days --- */}
          <div className="flex flex-col gap-2 rounded-md border p-3">
            <div>
              <Label htmlFor="payslip-absent">Absent deduction (PKR)</Label>
              <p className="text-xs text-muted-foreground">
                {payslip
                  ? payslip.absentDays +
                    " absent day(s) x " +
                    formatMoney(payslip.perDaySalary) +
                    " = " +
                    formatMoney(payslip.absentDays * payslip.perDaySalary) +
                    ". You can write another amount."
                  : ""}
              </p>
            </div>
            <Input
              id="payslip-absent"
              type="number"
              min={0}
              step="0.01"
              {...form.register("absentDeduction", { valueAsNumber: true })}
            />
            {form.formState.errors.absentDeduction ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.absentDeduction.message}
              </p>
            ) : null}
          </div>

          {/* --- Fines, each one with its reason --- */}
          <div className="flex flex-col gap-2 rounded-md border p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">Fines</p>
                <p className="text-xs text-muted-foreground">
                  Write why each fine was given. It is shown on the payslip.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fineRows.append({ reason: "", amount: 0 })}
              >
                <Plus className="h-4 w-4" />
                Add fine
              </Button>
            </div>

            {fineRows.fields.map((row, index) => {
              const fineError = form.formState.errors.fines?.[index];

              return (
                <div key={row.id} className="flex flex-col gap-1">
                  <div className="flex items-start gap-2">
                    <Input
                      placeholder="Reason (for example: damaged equipment)"
                      {...form.register(`fines.${index}.reason`)}
                    />
                    <Input
                      className="w-32 shrink-0"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="PKR"
                      {...form.register(`fines.${index}.amount`, { valueAsNumber: true })}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => fineRows.remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  {fineError?.reason || fineError?.amount ? (
                    <p className="text-xs text-destructive">
                      {fineError?.reason?.message || fineError?.amount?.message}
                    </p>
                  ) : null}
                </div>
              );
            })}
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

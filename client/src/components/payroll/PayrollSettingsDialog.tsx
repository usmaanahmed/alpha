import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePayrollSettings, useUpdatePayrollSettings } from "@/hooks/usePayroll";
import { payrollSettingsSchema } from "@/validators/payroll.schema";
import type { PayrollSettingsFormValues } from "@/validators/payroll.schema";

// A Select item cannot have an empty value, so "find it by the name" is
// written as this word in the dropdown and sent as "" to the server.
const AUTO_LEAVE_TYPE = "auto";

// One percentage box with its label and its error.
function PercentInput(props: {
  id: string;
  label: string;
  hint: string;
  error?: string;
  inputProps: React.ComponentProps<"input">;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <div className="relative">
        <Input
          id={props.id}
          type="number"
          step="0.01"
          min="0"
          className="pr-8"
          {...props.inputProps}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          %
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{props.hint}</p>
      {props.error ? <p className="text-sm text-destructive">{props.error}</p> : null}
    </div>
  );
}

// The payroll rules of the whole organization. The organization admin sets
// them once, and every salary and every payslip is counted with them.
export function PayrollSettingsDialog(props: {
  isOpen: boolean;
  canEdit: boolean;
  onClose: () => void;
}) {
  const settingsQuery = usePayrollSettings(props.isOpen);
  const updateSettings = useUpdatePayrollSettings();

  const form = useForm<PayrollSettingsFormValues>({
    resolver: zodResolver(payrollSettingsSchema),
  });

  // Fill the form with the saved settings every time the dialog opens.
  const data = settingsQuery.data;

  useEffect(() => {
    if (!props.isOpen || !data) {
      return;
    }

    form.reset({
      houseRentPercent: data.settings.houseRentPercent,
      utilitiesPercent: data.settings.utilitiesPercent,
      medicalPercent: data.settings.medicalPercent,
      eidBonusPercent: data.settings.eidBonusPercent,
      lateDaysPerDayOff: data.settings.lateDaysPerDayOff,
      annualLeaveType: data.settings.annualLeaveType || "",
    });
  }, [props.isOpen, data, form]);

  const annualLeaveType = form.watch("annualLeaveType");
  const errors = form.formState.errors;

  function onSubmit(values: PayrollSettingsFormValues) {
    updateSettings.mutate(values, { onSuccess: () => props.onClose() });
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Payroll settings</DialogTitle>
          <DialogDescription>
            These rules are used for every employee of the organization.
            Gross salary = basic + house rent + utilities.
          </DialogDescription>
        </DialogHeader>

        {!data ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
            {/* fieldset disabled greys out every box for a read-only person. */}
            <fieldset disabled={!props.canEdit} className="flex flex-col gap-5">
              {/* --- Allowances --- */}
              <div className="flex flex-col gap-3">
                <p className="text-sm font-semibold">Allowances (percentage of basic salary)</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <PercentInput
                    id="setting-house-rent"
                    label="House rent"
                    hint="Part of the gross salary"
                    error={errors.houseRentPercent?.message}
                    inputProps={form.register("houseRentPercent", { valueAsNumber: true })}
                  />
                  <PercentInput
                    id="setting-utilities"
                    label="Utilities"
                    hint="Part of the gross salary"
                    error={errors.utilitiesPercent?.message}
                    inputProps={form.register("utilitiesPercent", { valueAsNumber: true })}
                  />
                  <PercentInput
                    id="setting-medical"
                    label="Medical"
                    hint="Paid on top of the gross salary"
                    error={errors.medicalPercent?.message}
                    inputProps={form.register("medicalPercent", { valueAsNumber: true })}
                  />
                  <PercentInput
                    id="setting-eid"
                    label="Eid bonus"
                    hint="Only in the month you tick it when generating"
                    error={errors.eidBonusPercent?.message}
                    inputProps={form.register("eidBonusPercent", { valueAsNumber: true })}
                  />
                </div>
              </div>

              {/* --- Attendance rules --- */}
              <div className="flex flex-col gap-3">
                <p className="text-sm font-semibold">Attendance rules</p>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="setting-late-days">Late arrivals for one day off</Label>
                  <Input
                    id="setting-late-days"
                    type="number"
                    step="1"
                    min="1"
                    {...form.register("lateDaysPerDayOff", { valueAsNumber: true })}
                  />
                  <p className="text-xs text-muted-foreground">
                    A check in after 09:30 is late. With 3, every 3 late days in a
                    month take one day of gross salary.
                  </p>
                  {errors.lateDaysPerDayOff ? (
                    <p className="text-sm text-destructive">
                      {errors.lateDaysPerDayOff.message}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Half days are taken from</Label>
                  <Select
                    value={annualLeaveType ? annualLeaveType : AUTO_LEAVE_TYPE}
                    onValueChange={(value) => {
                      let next = value;

                      if (value === AUTO_LEAVE_TYPE) {
                        next = "";
                      }

                      form.setValue("annualLeaveType", next, { shouldValidate: true });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={AUTO_LEAVE_TYPE}>
                        The leave type with "annual" in its name
                      </SelectItem>
                      {data.leaveTypes.map((leaveType) => (
                        <SelectItem key={leaveType._id} value={leaveType._id}>
                          {leaveType.name} ({leaveType.daysPerYear} days a year)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    A check in after 12:00 is a half day. Each half day takes 0.5
                    day from this leave; when the leave is used up, it is taken
                    from the salary.{" "}
                    {data.usedLeaveTypeName
                      ? "Used now: " + data.usedLeaveTypeName + "."
                      : "No such leave type was found, so half days are taken from the salary."}
                  </p>
                </div>
              </div>
            </fieldset>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={props.onClose}>
                {props.canEdit ? "Cancel" : "Close"}
              </Button>
              {props.canEdit ? (
                <Button type="submit" disabled={updateSettings.isPending}>
                  {updateSettings.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save settings
                </Button>
              ) : null}
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

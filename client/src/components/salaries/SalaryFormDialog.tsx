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
import { PersonInline } from "@/components/common/PersonInline";
import { DeductionFields } from "@/components/payroll/DeductionFields";
import { MoneyLine } from "@/components/payroll/MoneyLine";
import { salarySchema } from "@/validators/salary.schema";
import type { SalaryFormValues } from "@/validators/salary.schema";
import { useEmployees } from "@/hooks/useEmployees";
import {
  useCreateSalary,
  useUpdateSalary,
  useSalarySettings,
} from "@/hooks/useSalaries";
import { EMPTY_DEDUCTIONS, calculateSalary } from "@/types/payroll.types";
import type { Salary } from "@/types/salary.types";

// The empty form we start from when we create a new salary structure.
const emptyForm: SalaryFormValues = {
  employeeId: "",
  basicSalary: 0,
  deductions: EMPTY_DEDUCTIONS,
};

// One dialog for both jobs:
// - salary is null  -> we are creating a new salary structure
// - salary is given -> we are editing that one
//
// Only the basic salary and the deductions are typed. The allowances, the
// gross and the net salary are counted from the payroll settings and shown
// live under the basic salary.
//
// takenEmployeeIds is everybody who already HAS a salary structure. An
// employee can have only one, so those people are not offered in the
// dropdown. The server refuses a second one as well.
export function SalaryFormDialog(props: {
  isOpen: boolean;
  salary: Salary | null;
  takenEmployeeIds: string[];
  onClose: () => void;
}) {
  const employeesQuery = useEmployees();
  const settingsQuery = useSalarySettings(props.isOpen);
  const createSalary = useCreateSalary();
  const updateSalary = useUpdateSalary();

  const form = useForm<SalaryFormValues>({
    resolver: zodResolver(salarySchema),
    defaultValues: emptyForm,
  });

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    if (!props.salary) {
      form.reset(emptyForm);
      return;
    }

    form.reset({
      employeeId: props.salary.employee ? props.salary.employee._id : "",
      basicSalary: props.salary.basicSalary,
      deductions: props.salary.deductions,
    });
  }, [props.isOpen, props.salary, form]);

  const employeeId = form.watch("employeeId");
  const basicSalary = form.watch("basicSalary");
  const deductions = form.watch("deductions");
  const settings = settingsQuery.data;

  // The people we may still give a salary to: the ones without a salary
  // structure, plus the person of the salary we are editing right now
  // (otherwise their own name would disappear from their own form).
  const choosableEmployees = (employeesQuery.data || []).filter((employee) => {
    if (props.salary && props.salary.employee?._id === employee._id) {
      return true;
    }

    return !props.takenEmployeeIds.includes(employee._id);
  });

  // The live preview. It needs the percentages, so it waits for them.
  let preview = null;

  if (settings) {
    preview = calculateSalary(basicSalary, settings, deductions);
  }

  // The deduction messages of zod, one per line.
  const deductionErrors = form.formState.errors.deductions;

  function onSubmit(values: SalaryFormValues) {
    if (props.salary) {
      updateSalary.mutate(
        { id: props.salary._id, values: values },
        { onSuccess: () => props.onClose() }
      );
    } else {
      createSalary.mutate(values, { onSuccess: () => props.onClose() });
    }
  }

  const isSaving = createSalary.isPending || updateSalary.isPending;

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {props.salary ? "Edit salary structure" : "Create salary structure"}
          </DialogTitle>
          <DialogDescription>
            Write the monthly basic salary and the deductions. House rent,
            utilities and medical come from the payroll settings.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          {/* --- The employee --- */}
          <div className="flex flex-col gap-2">
            <Label>Employee</Label>
            <Select
              value={employeeId}
              onValueChange={(value) =>
                form.setValue("employeeId", value, { shouldValidate: true })
              }
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    employeesQuery.isLoading
                      ? "Loading the people..."
                      : "Choose an employee"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {choosableEmployees.map((employee) => (
                  <SelectItem key={employee._id} value={employee._id}>
                    <PersonInline
                      name={employee.name}
                      photo={employee.photo}
                      note={employee.designation || employee.department?.name || ""}
                    />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              An employee can have only one salary structure, so the people who
              already have one are not in this list.
            </p>
            {form.formState.errors.employeeId ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.employeeId.message}
              </p>
            ) : null}
          </div>

          {/* --- The basic salary --- */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="salary-basic">Basic salary (PKR per month)</Label>
            <Input
              id="salary-basic"
              type="number"
              step="0.01"
              min="0"
              placeholder="0"
              {...form.register("basicSalary", { valueAsNumber: true })}
            />
            {form.formState.errors.basicSalary ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.basicSalary.message}
              </p>
            ) : null}
          </div>

          {/* --- The counted amounts, live --- */}
          <div className="rounded-md border border-dashed p-3">
            {!preview ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Reading the payroll settings...
              </p>
            ) : (
              <>
                <MoneyLine label="Basic salary" amount={preview.basicSalary} />
                <MoneyLine
                  label={"House rent (" + settings?.houseRentPercent + "% of basic)"}
                  amount={preview.houseRent}
                  sign="+"
                />
                <MoneyLine
                  label={"Utilities (" + settings?.utilitiesPercent + "% of basic)"}
                  amount={preview.utilities}
                  sign="+"
                />
                <MoneyLine label="Gross salary" amount={preview.grossSalary} strong />
                <MoneyLine
                  label={"Medical (" + settings?.medicalPercent + "% of basic)"}
                  amount={preview.medical}
                  sign="+"
                />
                <MoneyLine
                  label="Deductions"
                  amount={preview.totalDeductions}
                  sign="-"
                />
                <MoneyLine
                  label="Net salary (a normal month)"
                  note="Late arrivals, half days and the eid bonus are added by the monthly payroll."
                  amount={preview.netSalary}
                  strong
                />
              </>
            )}
          </div>

          {/* --- The four deductions --- */}
          <DeductionFields
            value={deductions}
            grossSalary={preview ? preview.grossSalary : 0}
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={props.onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {props.salary ? "Save changes" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

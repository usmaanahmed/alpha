import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  createEmployeeSchema,
  updateEmployeeSchema,
} from "@/validators/employee.schema";
import type { EmployeeFormValues } from "@/validators/employee.schema";
import { useCreateEmployee, useUpdateEmployee } from "@/hooks/useEmployees";
import { useActiveDepartments } from "@/hooks/useDepartments";
import { useActiveRoles } from "@/hooks/useRoles";
import { useSalaries } from "@/hooks/useSalaries";
import { useAuth } from "@/context/AuthContext";
import { PERMISSIONS } from "@/lib/permissions";
import { MoneyLine } from "@/components/payroll/MoneyLine";
import {
  BASIC_PERCENT,
  HOUSE_RENT_PERCENT,
  UTILITIES_PERCENT,
  deductionAmount,
  splitGross,
} from "@/types/payroll.types";
import { EmployeePhotoInput } from "./EmployeePhotoInput";
import { CitySelect } from "./CitySelect";
import { toDateInputValue } from "@/lib/date";
import type { Employee } from "@/types/employee.types";

// The empty form we start from when we add a new employee.
const emptyForm: EmployeeFormValues = {
  name: "",
  email: "",
  password: "",
  phone: "",
  departmentId: "",
  roleId: "",
  status: "active",
  designation: "",
  qualification: "",
  employmentType: "full_time",
  joiningDate: "",
  dateOfBirth: "",
  gender: "",
  address: "",
  city: "",
  exitDate: "",
  exitReason: "",
  photo: null,
  // The salary section: no gross yet.
  grossSalary: "",
  // A new salary starts with a meal deduction of 5,000 PKR, the user can change it.
  mealDeduction: "5000",
};

// One dialog for both jobs:
// - employee is null  -> we are adding a new employee
// - employee is given -> we are editing that employee
//
// When we add an employee we also ask a login password, because every
// employee gets a login account. When we edit, the password is not
// asked here, it has its own small dialog.
export function EmployeeFormDialog(props: {
  isOpen: boolean;
  employee: Employee | null;
  onClose: () => void;
}) {
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();

  // The dropdowns are filled from the database: the departments of my
  // organization and the roles the SaaS owner made active.
  const departmentsQuery = useActiveDepartments();
  const rolesQuery = useActiveRoles();

  const departments = departmentsQuery.data || [];
  const roles = rolesQuery.data || [];

  const isEditing = props.employee !== null;

  // The salary section is only for somebody who may create or edit salaries.
  // The server checks the same permissions again.
  const { can } = useAuth();
  const canSeeSalarySection =
    can(PERMISSIONS.SALARIES_CREATE) || can(PERMISSIONS.SALARIES_EDIT);

  // The salary this employee already has, to fill the section while editing.
  // It needs "salaries.view" to read the list.
  const salariesQuery = useSalaries(
    {},
    props.isOpen && isEditing && can(PERMISSIONS.SALARIES_VIEW)
  );
  const salaries = salariesQuery.data || [];
  const currentSalary = salaries.find(
    (salary) => salary.employee?._id === props.employee?._id
  );

  const form = useForm<EmployeeFormValues>({
    // While editing we use the rules without the password.
    resolver: zodResolver(isEditing ? updateEmployeeSchema : createEmployeeSchema),
    defaultValues: emptyForm,
  });

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    if (!props.employee) {
      // Adding a new employee, so start with an empty form.
      form.reset(emptyForm);
      return;
    }

    // Editing. The old department or the old role may be inactive now.
    // In that case we leave the dropdown empty so the user picks a new one.
    const oldDepartmentIsStillActive = departments.some(
      (department) => department._id === props.employee?.department._id
    );
    const oldRoleIsStillActive = roles.some(
      (role) => role._id === props.employee?.role._id
    );

    form.reset({
      name: props.employee.name,
      email: props.employee.email,
      password: "",
      phone: props.employee.phone,
      departmentId: oldDepartmentIsStillActive
        ? props.employee.department._id
        : "",
      roleId: oldRoleIsStillActive ? props.employee.role._id : "",
      status: props.employee.status,
      designation: props.employee.designation,
      qualification: props.employee.qualification || "",
      employmentType: props.employee.employmentType,
      joiningDate: toDateInputValue(props.employee.joiningDate),
      dateOfBirth: toDateInputValue(props.employee.dateOfBirth),
      gender: props.employee.gender,
      address: props.employee.address,
      city: props.employee.city || "",
      exitDate: toDateInputValue(props.employee.exitDate),
      exitReason: props.employee.exitReason,
      // The picture already on the server is not a File, so this stays null
      // and the old picture is only replaced when a new one is chosen.
      photo: null,
      // The salary the employee already has.
      grossSalary: currentSalary ? String(currentSalary.grossSalary) : "",
      // The meal deduction the salary has now (5000 if there is no salary yet).
      mealDeduction: currentSalary
        ? String(deductionAmount(currentSalary.deductions.meal, currentSalary.grossSalary))
        : "5000",
    });
  }, [props.isOpen, props.employee, departments, roles, currentSalary, form]);

  function onSubmit(values: EmployeeFormValues) {
    const shared = {
      name: values.name,
      email: values.email,
      phone: values.phone,
      departmentId: values.departmentId,
      roleId: values.roleId,
      status: values.status,
      designation: values.designation,
      qualification: values.qualification,
      employmentType: values.employmentType,
      joiningDate: values.joiningDate,
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      address: values.address,
      city: values.city,
      exitDate: values.exitDate,
      exitReason: values.exitReason,
      photo: values.photo,
      grossSalary: values.grossSalary,
      mealDeduction: values.mealDeduction,
    };

    if (props.employee) {
      // The password is not part of the edit request.
      updateEmployee.mutate(
        { id: props.employee._id, values: shared },
        { onSuccess: () => props.onClose() }
      );
    } else {
      createEmployee.mutate(
        { ...shared, password: values.password },
        { onSuccess: () => props.onClose() }
      );
    }
  }

  const isSaving = createEmployee.isPending || updateEmployee.isPending;

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      {/* The form is long now, so the dialog gets its own scrollbar. */}
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {props.employee ? "Edit employee" : "Add employee"}
          </DialogTitle>
          <DialogDescription>
            Choose one department of your organization and one role. An
            employee with the role "Manager" can also give tasks to the other
            employees of the same department, and an employee with the role
            "HR" can manage the holidays, the leaves and the attendance.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <EmployeePhotoInput
            currentPhoto={props.employee?.photo || ""}
            file={form.watch("photo") || null}
            onChange={(file) => form.setValue("photo", file)}
          />

          {/* --- Login and contact --- */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-name">Full name</Label>
              <Input
                id="employee-name"
                placeholder="John Doe"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-email">Email</Label>
              <Input
                id="employee-email"
                type="email"
                placeholder="john@company.com"
                {...form.register("email")}
              />
              {form.formState.errors.email ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            {/* The password is asked only one time, when we add the employee. */}
            {!isEditing ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="employee-password">Login password</Label>
                <Input
                  id="employee-password"
                  type="text"
                  placeholder="At least 6 characters"
                  {...form.register("password")}
                />
                {form.formState.errors.password ? (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.password.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-phone">Phone (optional)</Label>
              <Input
                id="employee-phone"
                placeholder="01700000000"
                {...form.register("phone")}
              />
            </div>
          </div>

          {/* --- Where the employee works --- */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Department</Label>
              <Select
                value={form.watch("departmentId")}
                onValueChange={(value) =>
                  form.setValue("departmentId", value, { shouldValidate: true })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem key={department._id} value={department._id}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {departments.length === 0 && !departmentsQuery.isLoading ? (
                <p className="text-xs text-muted-foreground">
                  You have no active department yet. Create one first.
                </p>
              ) : null}
              {form.formState.errors.departmentId ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.departmentId.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label>Role</Label>
              <Select
                value={form.watch("roleId")}
                onValueChange={(value) =>
                  form.setValue("roleId", value, { shouldValidate: true })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role._id} value={role._id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {roles.length === 0 && !rolesQuery.isLoading ? (
                <p className="text-xs text-muted-foreground">
                  No role is available. The SaaS owner must add an active role.
                </p>
              ) : null}
              {form.formState.errors.roleId ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.roleId.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-designation">
                Designation (optional)
              </Label>
              <Input
                id="employee-designation"
                placeholder="Senior Developer"
                {...form.register("designation")}
              />
              <p className="text-xs text-muted-foreground">
                The job title. The role above decides what the person may do
                in the app, this is only text.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-qualification">
                Qualification (optional)
              </Label>
              <Input
                id="employee-qualification"
                placeholder="BSc Computer Science"
                {...form.register("qualification")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Employment type</Label>
              <Select
                value={form.watch("employmentType")}
                onValueChange={(value) =>
                  form.setValue(
                    "employmentType",
                    value as EmployeeFormValues["employmentType"]
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose the type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_time">Full time</SelectItem>
                  <SelectItem value="part_time">Part time</SelectItem>
                  <SelectItem value="intern">Intern</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-joining">Joining date (optional)</Label>
              <Input
                id="employee-joining"
                type="date"
                {...form.register("joiningDate")}
              />
            </div>
          </div>

          {/* --- Personal --- */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="employee-birth">Date of birth (optional)</Label>
              <Input
                id="employee-birth"
                type="date"
                {...form.register("dateOfBirth")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Gender (optional)</Label>
              <Select
                value={form.watch("gender") || "not_set"}
                onValueChange={(value) =>
                  form.setValue(
                    "gender",
                    value === "not_set"
                      ? ""
                      : (value as EmployeeFormValues["gender"])
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_set">Not set</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="employee-city">City (optional)</Label>
            <CitySelect
              id="employee-city"
              value={form.watch("city") || ""}
              onChange={(city) => form.setValue("city", city)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="employee-address">Address (optional)</Label>
            <Textarea
              id="employee-address"
              rows={2}
              placeholder="Street, city, country"
              {...form.register("address")}
            />
          </div>

          {/* --- Status and exit --- */}
          <div className="flex flex-col gap-2">
            <Label>Status</Label>
            <Select
              value={form.watch("status")}
              onValueChange={(value) =>
                form.setValue("status", value as "active" | "inactive")
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* The exit fields only make sense once the person has left, so
              they appear only when the status is inactive. */}
          {form.watch("status") === "inactive" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="employee-exit-date">Exit date (optional)</Label>
                <Input
                  id="employee-exit-date"
                  type="date"
                  {...form.register("exitDate")}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="employee-exit-reason">
                  Exit reason (optional)
                </Label>
                <Input
                  id="employee-exit-reason"
                  placeholder="Resigned"
                  {...form.register("exitReason")}
                />
              </div>
            </div>
          ) : null}

          {/* --- Salary --- */}
          {canSeeSalarySection ? (
            <div className="flex flex-col gap-4 rounded-md border p-3">
              <p className="text-sm font-semibold">Salary</p>

              <div className="flex flex-col gap-2">
                <Label htmlFor="employee-gross">Gross salary (PKR per month)</Label>
                <Input
                  id="employee-gross"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  {...form.register("grossSalary")}
                />
                {form.formState.errors.grossSalary ? (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.grossSalary.message}
                  </p>
                ) : null}
              </div>

              {/* A new salary starts with 5000. Changing it later only affects the
                  payroll of the current month, older payslips keep their own amount. */}
              {!isEditing || currentSalary ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="employee-meal">Meal deduction (PKR per month)</Label>
                  <Input
                    id="employee-meal"
                    type="number"
                    step="0.01"
                    min="0"
                    {...form.register("mealDeduction")}
                  />
                  {form.formState.errors.mealDeduction ? (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.mealDeduction.message}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* The live split, in the order: basic, house rent, utilities. */}
              {Number(form.watch("grossSalary")) > 0 ? (
                <div className="rounded-md border border-dashed p-3">
                  <MoneyLine
                    label={"Basic salary (" + BASIC_PERCENT + "%)"}
                    amount={splitGross(Number(form.watch("grossSalary"))).basic}
                  />
                  <MoneyLine
                    label={"House rent (" + HOUSE_RENT_PERCENT + "%)"}
                    amount={splitGross(Number(form.watch("grossSalary"))).houseRent}
                  />
                  <MoneyLine
                    label={"Utilities (" + UTILITIES_PERCENT + "%)"}
                    amount={splitGross(Number(form.watch("grossSalary"))).utilities}
                  />
                  <MoneyLine
                    label="Gross salary"
                    amount={splitGross(Number(form.watch("grossSalary"))).gross}
                    strong
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={props.onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {props.employee ? "Save changes" : "Add employee"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

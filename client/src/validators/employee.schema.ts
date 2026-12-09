import { z } from "zod";

// A money box of the salary section. Empty is fine.
function amountText(name: string) {
  return z
    .string()
    .optional()
    .refine(
      (text) => !text || text.trim() === "" || Number(text) >= 0,
      "The " + name + " cannot be negative"
    );
}

// Rules for the "add employee" form.
// The password is the one this employee will use to login.
//
// The HR fields at the bottom are all optional, because an organization
// may want to add somebody quickly and fill the rest later. The picture is
// a real File object that comes from the <input type="file">, or null when
// no picture was chosen.
export const createEmployeeSchema = z.object({
  name: z.string().min(2, "Employee name must be at least 2 characters"),
  email: z.email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().optional(),
  departmentId: z.string().min(1, "Please choose a department"),
  roleId: z.string().min(1, "Please choose a role"),
  status: z.enum(["active", "inactive"]),

  // --- HR profile ---
  designation: z.string().optional(),
  qualification: z.string().optional(),
  employmentType: z.enum(["full_time", "part_time", "intern", "contract"]),
  joiningDate: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other", ""]),
  address: z.string().optional(),
  city: z.string().optional(),
  exitDate: z.string().optional(),
  exitReason: z.string().optional(),
  photo: z.instanceof(File).nullable().optional(),

  // --- Salary (optional) ---
  // Text from the number boxes. Empty is allowed, otherwise it must be a
  // number that is not negative.
  grossSalary: amountText("gross salary"),
  // The meal deduction (PKR) a new salary starts with. The form fills in 5000.
  mealDeduction: amountText("meal deduction"),
});

// Rules for the "edit employee" form. They are the same rules, only the
// password is not asked any more, because it has its own small form.
// extend() means "take the schema above and change this one field".
export const updateEmployeeSchema = createEmployeeSchema.extend({
  password: z.string(),
});

export type EmployeeFormValues = z.infer<typeof createEmployeeSchema>;

// Rules for the "My Profile" form: only the personal facts of the employee.
export const myProfileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional(),
  qualification: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other", ""]),
  address: z.string().optional(),
  city: z.string().optional(),
  photo: z.instanceof(File).nullable().optional(),
});

export type MyProfileFormValues = z.infer<typeof myProfileSchema>;

// Rules for the "change password" form of one employee.
export const employeePasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type EmployeePasswordFormValues = z.infer<typeof employeePasswordSchema>;

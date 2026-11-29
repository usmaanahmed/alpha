// Everything the salary screens need: the shapes the server sends and the
// small functions that format the numbers.
import type { SalaryBreakdown, SalaryDeductions } from "@/types/payroll.types";

// The employee a salary belongs to. The server sends these fields already
// filled in (that is what populate does), so the table can show the name and
// the picture without a second request.
export interface SalaryEmployee {
  _id: string;
  name: string;
  email: string;
  photo: string;
  designation: string;
  status: "active" | "inactive";
}

// The salary structure of one employee. An employee has at most one.
//
// Only basicSalary and deductions are typed by hand. breakdown holds every
// amount the server counted from the payroll settings (house rent,
// utilities, medical, gross and net).
export interface Salary {
  _id: string;
  employee: SalaryEmployee | null;
  basicSalary: number;
  deductions: SalaryDeductions;
  breakdown: SalaryBreakdown;
  createdAt: string;
  updatedAt: string;
}

// 45000 -> "45,000.00". Money is always shown with two decimals, so a column
// of amounts lines up under itself.
export function formatMoney(amount: number) {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// "2026-08-01T00:00:00.000Z" -> "1 Aug 2026", for the "Created" column.
export function formatSalaryDate(value: string | null) {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

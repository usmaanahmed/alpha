import { axiosClient } from "./axiosClient";
import type {
  Payslip,
  PayslipFine,
  PayrollSettingsResponse,
  SalaryDeductions,
} from "@/types/payroll.types";

// What the payroll settings form sends.
export interface PayrollSettingsValues {
  medicalPercent: number;
  eidBonusPercent: number;
  lateDaysPerDayOff: number;
  // "" means: find the leave type with "annual" in its name.
  annualLeaveType: string;
}

// What the "Generate payroll" dialog sends.
export interface GeneratePayrollValues {
  year: number;
  month: number;
  includeEidBonus: boolean;
}

// What the "Edit payslip" dialog sends.
export interface PayslipValues {
  deductions: SalaryDeductions;
  includeEidBonus: boolean;
  absentDeduction: number;
  fines: PayslipFine[];
}

export async function getPayrollSettingsRequest() {
  const response = await axiosClient.get("/payroll/settings");
  return response.data.data as PayrollSettingsResponse;
}

export async function updatePayrollSettingsRequest(values: PayrollSettingsValues) {
  const response = await axiosClient.put("/payroll/settings", values);
  return response.data;
}

// The payslips of one month. month is 1 for January.
export async function getPayslipsRequest(year: number, month: number) {
  const response = await axiosClient.get("/payroll", {
    params: { year: year, month: month },
  });
  return response.data.data as Payslip[];
}

export async function getPayslipRequest(id: string) {
  const response = await axiosClient.get("/payroll/" + id);
  return response.data.data as Payslip;
}

export async function generatePayrollRequest(values: GeneratePayrollValues) {
  const response = await axiosClient.post("/payroll/generate", values);
  // The server answers with a sentence like "8 new, 2 updated".
  return response.data.message as string;
}

export async function updatePayslipRequest(id: string, values: PayslipValues) {
  const response = await axiosClient.put("/payroll/" + id, values);
  return response.data;
}

export async function markPayslipPaidRequest(id: string) {
  const response = await axiosClient.patch("/payroll/" + id + "/paid");
  return response.data;
}

export async function deletePayslipRequest(id: string) {
  const response = await axiosClient.delete("/payroll/" + id);
  return response.data;
}

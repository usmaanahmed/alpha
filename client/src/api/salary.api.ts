import { axiosClient } from "./axiosClient";
import type { Salary } from "@/types/salary.types";
import type { PayrollSettings } from "@/types/payroll.types";

// The search and the sort the list can be asked for. Every one of
// them is optional: without any of them the server sends every salary of the
// organization, newest first.
//
// The salary table itself searches and sorts in the browser, exactly like
// every other table of this app. These options are here for the times the
// list has to come back already narrowed, for example from a link or from
// another tool talking to the API.
export interface SalaryListOptions {
  search?: string;
  sortBy?: "employeeName" | "basicSalary" | "grossSalary" | "netSalary" | "createdAt";
  sortOrder?: "asc" | "desc";
}

// All salary structures of the logged in organization.
export async function getSalariesRequest(options: SalaryListOptions = {}) {
  const response = await axiosClient.get("/salaries", {
    // axios turns this object into "?search=ali&sortBy=basicSalary".
    params: {
      search: options.search || undefined,
      sortBy: options.sortBy || undefined,
      sortOrder: options.sortOrder || undefined,
    },
  });

  return response.data.data as Salary[];
}

// The allowance percentages of the payroll settings, for the live preview
// of the salary form.
export async function getSalarySettingsRequest() {
  const response = await axiosClient.get("/salaries/settings");
  return response.data.data as PayrollSettings;
}

// One salary structure with all its amounts.
export async function getSalaryRequest(id: string) {
  const response = await axiosClient.get("/salaries/" + id);
  return response.data.data as Salary;
}

export async function deleteSalaryRequest(id: string) {
  const response = await axiosClient.delete("/salaries/" + id);
  return response.data;
}

// Salary rules live here.
//
// The form only sends the basic salary and the deductions. The allowances,
// the gross and the net salary are counted here with the percentages from
// the payroll settings, so they can never disagree with those settings.
import mongoose from "mongoose";
import * as salaryRepository from "./salary.repository.js";
import { readPayrollSettings } from "../../utils/payrollSettings.util.js";
import { calculateSalary, cleanDeductions } from "../../utils/payrollMath.util.js";
import type { PayrollSettingsValues } from "../../types/payroll.types.js";
import type {
  SalaryInput,
  SalaryResult,
  SalaryListOptions,
  SalaryFilter,
  SalaryRow,
  SalaryDetails,
} from "./salary.types.js";

// Find the employee the form chose, but only inside MY organization.
//
// employee is null when something is wrong, so the controller only has to
// send the message back.
async function findEmployee(organizationId: string, employeeId: string) {
  // A wrong id would crash the database call, so we look at it first.
  if (!mongoose.isValidObjectId(employeeId)) {
    return { employee: null, message: "Please choose an employee" };
  }

  const employee = await salaryRepository.findEmployeeById(organizationId, employeeId);

  if (!employee) {
    return {
      employee: null,
      message: "Please choose an employee of your organization",
    };
  }

  return { employee: employee, message: "" };
}

// Put the counted amounts next to one salary.
//
// The salary page shows what the employee earns in a normal month, so the
// eid bonus is left out here (false). It is only added by the monthly payroll
// in the month the organization gives it.
function addBreakdown(salary: SalaryRow, settings: PayrollSettingsValues): SalaryDetails {
  // Old salaries were saved before the deductions existed, so we clean them.
  const deductions = cleanDeductions(salary.deductions);
  const breakdown = calculateSalary(salary.basicSalary, settings, deductions, false);

  return {
    _id: salary._id,
    organization: salary.organization,
    employee: salary.employee,
    basicSalary: salary.basicSalary,
    deductions: deductions,
    createdAt: salary.createdAt,
    updatedAt: salary.updatedAt,
    breakdown: breakdown,
  };
}

// Read one salary again after saving it, with its counted amounts.
async function readSalaryDetails(organizationId: string, salaryId: string) {
  const salary = await salaryRepository.findSalaryDetails(organizationId, salaryId);

  if (!salary) {
    return null;
  }

  const settings = await readPayrollSettings(organizationId);
  return addBreakdown(salary, settings);
}

// GET /api/salaries/settings
// The allowance percentages, so the salary form can show the gross and the
// net salary while the person is still typing the basic salary.
export async function getSalarySettings(organizationId: string) {
  return readPayrollSettings(organizationId);
}

// POST /api/salaries
// Create the salary structure of one employee.
export async function createSalary(
  organizationId: string,
  input: SalaryInput
): Promise<SalaryResult> {
  // We always take the organization id from the login token, never from the
  // request body, so one organization can never touch another one.

  const found = await findEmployee(organizationId, input.employeeId);

  if (!found.employee) {
    return {
      status: "invalid",
      message: found.message,
    };
  }

  // Every employee can have only one salary structure.
  const existingSalary = await salaryRepository.findSalaryByEmployee(
    organizationId,
    String(found.employee._id)
  );

  if (existingSalary) {
    return {
      status: "invalid",
      message:
        found.employee.name +
        " already has a salary structure. Edit that one instead of adding a second.",
    };
  }

  const salary = await salaryRepository.insertSalary(
    organizationId,
    String(found.employee._id),
    input
  );

  const savedSalary = await readSalaryDetails(organizationId, String(salary._id));

  return {
    status: "success",
    message: "Salary structure created successfully",
    salary: savedSalary,
  };
}

// List options have already been read from the request by the controller.
export async function getAllSalaries(
  organizationId: string,
  options: SalaryListOptions
) {
  const filter: SalaryFilter = { organization: organizationId };

  if (options.search !== "") {
    const employees = await salaryRepository.findEmployeesByName(organizationId, options.search);
    const employeeIds: mongoose.Types.ObjectId[] = [];

    for (const employee of employees) {
      employeeIds.push(new mongoose.Types.ObjectId(String(employee._id)));
    }

    filter.employee = { $in: employeeIds };
  }

  let sortOrder: 1 | -1 = -1;

  if (options.sortOrder === "asc") {
    sortOrder = 1;
  }

  // Only these two are real fields of the database. The others are sorted
  // below, after the amounts are counted.
  let sortField = "createdAt";

  if (options.sortBy === "basicSalary") {
    sortField = "basicSalary";
  }

  const rows = await salaryRepository.findSalaries(filter, sortField, sortOrder);

  // Count the amounts of every salary with the same settings.
  const settings = await readPayrollSettings(organizationId);
  const salaries: SalaryDetails[] = [];

  for (const row of rows) {
    salaries.push(addBreakdown(row, settings));
  }

  // Employee names are in another collection, so compare the populated names here.
  // A missing employee uses an empty name and does not crash the list.
  if (options.sortBy === "employeeName") {
    salaries.sort(function (first, second) {
      let firstName = "";
      let secondName = "";

      if (first.employee) {
        firstName = first.employee.name || "";
      }

      if (second.employee) {
        secondName = second.employee.name || "";
      }

      return firstName.localeCompare(secondName) * sortOrder;
    });
  }

  // The gross and the net salary are counted, not saved, so they are sorted here.
  if (options.sortBy === "grossSalary") {
    salaries.sort(function (first, second) {
      return (first.breakdown.grossSalary - second.breakdown.grossSalary) * sortOrder;
    });
  }

  if (options.sortBy === "netSalary") {
    salaries.sort(function (first, second) {
      return (first.breakdown.netSalary - second.breakdown.netSalary) * sortOrder;
    });
  }

  return salaries;
}

// GET /api/salaries/:id
// One salary structure with all its amounts, for the view dialog.
export async function getSalary(
  organizationId: string,
  salaryId: string
): Promise<SalaryResult> {
  // The organization id is part of the search, so nobody can read the salary
  // of another organization by guessing an id.
  const salary = await readSalaryDetails(organizationId, salaryId);

  if (!salary) {
    return {
      status: "not_found",
      message: "Salary structure not found",
    };
  }

  return {
    status: "success",
    message: "",
    salary: salary,
  };
}

// PUT /api/salaries/:id
// Change the basic salary and the deductions of one employee.
export async function updateSalary(
  organizationId: string,
  salaryId: string,
  input: SalaryInput
): Promise<SalaryResult> {
  const salary = await salaryRepository.findSalaryById(organizationId, salaryId);

  if (!salary) {
    return {
      status: "not_found",
      message: "Salary structure not found",
    };
  }

  const found = await findEmployee(organizationId, input.employeeId);

  if (!found.employee) {
    return {
      status: "invalid",
      message: found.message,
    };
  }

  // The salary can move to another employee only if they have no other structure.
  const otherSalary = await salaryRepository.findSalaryByEmployee(
    organizationId,
    String(found.employee._id)
  );

  // The employee can keep this structure, but cannot have a different one too.
  if (otherSalary) {
    if (String(otherSalary._id) !== String(salary._id)) {
      return {
        status: "invalid",
        message:
          found.employee.name +
          " already has a salary structure. Edit that one instead of adding a second.",
      };
    }
  }

  salary.employee = new mongoose.Types.ObjectId(String(found.employee._id));
  salary.basicSalary = input.basicSalary;
  salary.deductions = input.deductions;
  await salaryRepository.saveSalary(salary);

  const savedSalary = await readSalaryDetails(organizationId, String(salary._id));

  return {
    status: "success",
    message: "Salary structure updated successfully",
    salary: savedSalary,
  };
}

// DELETE /api/salaries/:id
export async function deleteSalary(
  organizationId: string,
  salaryId: string
): Promise<SalaryResult> {
  const salary = await salaryRepository.findSalaryById(organizationId, salaryId);

  if (!salary) {
    return {
      status: "not_found",
      message: "Salary structure not found",
    };
  }

  // The employee keeps their job, they simply have no salary structure any
  // more. Payslips that were already made stay as they are, because they
  // keep their own copy of every amount.
  await salaryRepository.removeSalary(String(salary._id));

  return {
    status: "success",
    message: "Salary structure deleted successfully",
  };
}

// Salary rules live here.
//
// The form only sends the basic salary and the deductions. The allowances,
// the gross and the net salary are counted here with the percentages from
// the payroll settings, so they can never disagree with those settings.
import mongoose from "mongoose";
import * as salaryRepository from "./salary.repository.js";
import { readPayrollSettings } from "../../utils/payrollSettings.util.js";
import {
  calculateSalary,
  cleanDeductions,
  DEFAULT_MEAL_DEDUCTION,
} from "../../utils/payrollMath.util.js";
import type { PayrollSettingsValues } from "../../types/payroll.types.js";
import type { SalaryAccess, SalaryFormFields } from "../employee/employee.types.js";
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
  const breakdown = calculateSalary(salary.grossSalary, settings, deductions, false);

  return {
    _id: salary._id,
    organization: salary.organization,
    employee: salary.employee,
    grossSalary: salary.grossSalary,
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

// Used by the employee form, which has a salary section.
//
// The gross salary is text from the form. An empty one means the person
// left the section alone, so nothing is saved. Otherwise the salary of this
// employee is created (with the default meal deduction of 5,000 PKR), or its
// gross salary and meal deduction are changed if it already exists. The other
// deductions of an existing salary are never touched here.
// Payslips that were already made keep their own copy of the meal deduction,
// so a new meal amount only reaches the payslips made after the change.
export async function saveSalaryOfEmployee(
  organizationId: string,
  employeeId: string,
  fields: SalaryFormFields,
  access: SalaryAccess
) {
  const grossText = (fields.grossSalary || "").trim();

  if (grossText === "") {
    return;
  }

  const grossSalary = Number(grossText);

  const salary = await salaryRepository.findSalaryByEmployee(organizationId, employeeId);

  if (salary) {
    // An existing salary needs the permission to edit.
    if (!access.canEdit) {
      return;
    }

    salary.grossSalary = grossSalary;

    // An empty meal field means "leave the meal deduction as it is".
    const newMealText = (fields.mealDeduction || "").trim();
    if (newMealText !== "") {
      salary.deductions.meal = { mode: "amount", value: Number(newMealText) };
    }

    await salaryRepository.saveSalary(salary);
    return;
  }

  // A new salary needs the permission to create.
  if (!access.canCreate) {
    return;
  }

  // The meal deduction typed in the form. If it was left empty we use the default.
  let mealDeduction = DEFAULT_MEAL_DEDUCTION;
  const mealText = (fields.mealDeduction || "").trim();
  if (mealText !== "") {
    mealDeduction = Number(mealText);
  }

  await salaryRepository.insertSalary(organizationId, employeeId, {
    employeeId: employeeId,
    grossSalary: grossSalary,
    deductions: {
      loan: { mode: "amount", value: 0 },
      meal: { mode: "amount", value: mealDeduction },
      leave: { mode: "amount", value: 0 },
      tax: { mode: "amount", value: 0 },
    },
  });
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
  // below, after the amounts are counted. The basic salary is always 65% of
  // the gross, so sorting by basic salary sorts by gross salary.
  let sortField = "createdAt";

  if (options.sortBy === "basicSalary" || options.sortBy === "grossSalary") {
    sortField = "grossSalary";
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
  salary.grossSalary = input.grossSalary;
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

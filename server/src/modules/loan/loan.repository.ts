import { Employee } from "../employee/employee.model.js";
import { Salary } from "../salary/salary.model.js";
import { Loan } from "./loan.model.js";
import { LoanCollection } from "./loanCollection.model.js";

// The active employees of one organization, with the name of their role.
export async function findActiveEmployees(organizationId: string) {
  return Employee.find({ organization: organizationId, status: "active" })
    .populate<{ role: { name: string } | null }>("role", "name")
    .sort({ name: 1 })
    .lean();
}

// The gross salary of every employee that has a salary structure.
export async function findGrossSalaries(organizationId: string) {
  return Salary.find({ organization: organizationId })
    .select("employee grossSalary")
    .lean();
}

// One active employee of this organization, with the name of the role.
// The organization id is part of the search, so nobody can apply a loan for
// the employee of another organization by guessing an id.
export async function findActiveEmployeeById(organizationId: string, employeeId: string) {
  return Employee.findOne({ _id: employeeId, organization: organizationId, status: "active" })
    .populate<{ role: { name: string } | null }>("role", "name")
    .lean();
}

export async function insertLoan(
  organizationId: string,
  employeeId: string,
  amount: number,
  installmentMonths: number,
  monthlyInstallment: number,
  loanDate: Date
) {
  return Loan.create({
    organization: organizationId,
    employee: employeeId,
    amount: amount,
    installmentMonths: installmentMonths,
    monthlyInstallment: monthlyInstallment,
    loanDate: loanDate,
  });
}

// Every loan of one organization with its employee, oldest first.
export async function findLoans(organizationId: string) {
  return Loan.find({ organization: organizationId })
    .populate<{
      employee: { _id: unknown; name: string; designation: string; photo: string } | null;
    }>("employee", "name designation photo")
    .sort({ createdAt: 1 })
    .lean();
}

// Save the payments of a previous loan, one collected installment per month.
export async function insertCollections(
  organizationId: string,
  loanId: string,
  employeeId: string,
  payments: { year: number; month: number; amount: number }[]
) {
  const rows = payments.map((payment) => ({
    organization: organizationId,
    loan: loanId,
    employee: employeeId,
    year: payment.year,
    month: payment.month,
    amount: Math.round(payment.amount * 100) / 100,
  }));

  return LoanCollection.insertMany(rows);
}

export async function findLoanById(organizationId: string, loanId: string) {
  return Loan.findOne({ _id: loanId, organization: organizationId }).lean();
}

export async function findCollectionsOfOrganization(organizationId: string) {
  return LoanCollection.find({ organization: organizationId })
    .select("loan year month amount createdAt")
    .lean();
}

export async function findCollectionsOfLoan(loanId: string) {
  return LoanCollection.find({ loan: loanId }).select("year month amount").lean();
}

export async function insertCollection(
  organizationId: string,
  loanId: string,
  employeeId: string,
  year: number,
  month: number,
  amount: number
) {
  return LoanCollection.create({
    organization: organizationId,
    loan: loanId,
    employee: employeeId,
    year: year,
    month: month,
    amount: amount,
  });
}

// Every loan of ONE employee, oldest first.
export async function findLoansOfEmployee(organizationId: string, employeeId: string) {
  return Loan.find({ organization: organizationId, employee: employeeId })
    .sort({ createdAt: 1 })
    .lean();
}

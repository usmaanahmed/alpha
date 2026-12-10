// The business rules of the loans.
import * as loanRepository from "./loan.repository.js";
import mongoose from "mongoose";
import { toDayStart, isFutureDay } from "../../utils/date.util.js";
import { MAX_CAR_LOAN_MONTHS, isManager, splitCarPrice } from "../../utils/carLoan.util.js";
import type {
  CollectableMonth,
  LoanDue,
  LoanEmployeeRow,
  LoanEmployeesResult,
  LoanPaymentSplit,
  LoanInput,
  CollectInput,
  CollectResult,
  EmployeeLoanGroup,
  LoanHistoryItem,
  LoanPaymentItem,
  LoanResult,
  PendingLoanRow,
  PreviousPayment,
} from "./loan.types.js";

// The most an employee can borrow, by role (PKR).
export const MANAGER_LOAN_LIMIT = 500000;
export const EMPLOYEE_LOAN_LIMIT = 200000;

// A loan is paid back in equal monthly installments over this many months.
export const LOAN_INSTALLMENT_MONTHS = 12;

// A manager is an employee whose role is called "Manager". Everybody else
// gets the employee limit.
export function loanLimitOfRole(roleName: string): number {
  if (roleName.trim().toLowerCase() === "manager") {
    return MANAGER_LOAN_LIMIT;
  }

  return EMPLOYEE_LOAN_LIMIT;
}

// The sentence shown when somebody asks for more than their limit, for
// example "A Manager cannot take a loan of more than PKR 500,000."
export function loanLimitMessage(roleName: string): string {
  const limit = loanLimitOfRole(roleName);
  const formattedLimit = limit.toLocaleString("en-US");

  if (limit === MANAGER_LOAN_LIMIT) {
    return "A Manager cannot take a loan of more than PKR " + formattedLimit + ".";
  }

  return "An Employee cannot take a loan of more than PKR " + formattedLimit + ".";
}

// GET /api/loans/employees
// Every active employee with the loan amount they can apply for.
export async function getLoanEmployees(organizationId: string): Promise<LoanEmployeesResult> {
  const employees = await loanRepository.findActiveEmployees(organizationId);
  const salaries = await loanRepository.findGrossSalaries(organizationId);

  // Put the gross salaries in a lookup by employee id, so we do not search
  // the whole salary list again for every employee.
  const grossByEmployee: Record<string, number> = {};

  for (const salary of salaries) {
    grossByEmployee[String(salary.employee)] = salary.grossSalary;
  }

  const rows: LoanEmployeeRow[] = [];

  for (const employee of employees) {
    const employeeId = String(employee._id);
    const roleName = employee.role ? employee.role.name : "";
    let grossSalary: number | null = null;

    if (grossByEmployee[employeeId] !== undefined) {
      grossSalary = grossByEmployee[employeeId];
    }

    rows.push({
      _id: employeeId,
      name: employee.name,
      email: employee.email,
      designation: employee.designation || "",
      photo: employee.photo || "",
      roleName: roleName,
      grossSalary: grossSalary,
      maxLoanAmount: loanLimitOfRole(roleName),
      limitMessage: loanLimitMessage(roleName),
      canApplyCarLoan: isManager(roleName),
    });
  }

  return { employees: rows, installmentMonths: LOAN_INSTALLMENT_MONTHS };
}

// POST /api/loans
// Save the loan the admin applied for.
export async function createLoan(organizationId: string, input: LoanInput): Promise<LoanResult> {
  // The employee must be an active employee of MY organization.
  if (!mongoose.isValidObjectId(input.employeeId)) {
    return { status: "invalid", message: "Please choose an employee" };
  }

  const employee = await loanRepository.findActiveEmployeeById(organizationId, input.employeeId);

  if (!employee) {
    return { status: "invalid", message: "Please choose an employee of your organization" };
  }

  const roleName = employee.role ? employee.role.name : "";

  // A car loan: only a Manager, always 60 months. The car price is shared
  // 50% / 50%, and only the employee's half is a loan to pay back.
  if (input.loanType === "car") {
    if (!isManager(roleName)) {
      return { status: "invalid", message: "Only a Manager can have a car loan" };
    }

    const split = splitCarPrice(input.amount);

    const carLoan = await loanRepository.insertLoan(
      organizationId,
      String(employee._id),
      split.employeeFinancedAmount,
      MAX_CAR_LOAN_MONTHS,
      split.employeeMonthly,
      new Date()
    );

    return { status: "success", message: "Car loan applied successfully", data: carLoan };
  }

  // The limit is decided here on the server, whatever the browser says.
  const maxLoanAmount = loanLimitOfRole(roleName);

  if (input.amount > maxLoanAmount) {
    return {
      status: "invalid",
      message: loanLimitMessage(roleName),
    };
  }

  // Equal installments, rounded to two decimals.
  const monthlyInstallment = Math.round((input.amount / LOAN_INSTALLMENT_MONTHS) * 100) / 100;

  // A loan from before this software has its own day and the payments that
  // were already made, month by month. A new loan is taken today and has no
  // payment yet.
  let loanDate = new Date();

  if (input.loanDate) {
    const givenDay = toDayStart(input.loanDate);

    if (!givenDay) {
      return { status: "invalid", message: "Please choose a valid loan date" };
    }

    if (isFutureDay(givenDay)) {
      return { status: "invalid", message: "The loan date cannot be in the future" };
    }

    loanDate = givenDay;
  }

  const payments = input.payments || [];

  // Payments only make sense together with the day the loan was taken, because
  // the months are counted from that day.
  if (payments.length > 0 && !input.loanDate) {
    return { status: "invalid", message: "Please choose the loan date first" };
  }

  const paymentMessage = checkPreviousPayments(loanDate, input.amount, payments);

  if (paymentMessage !== "") {
    return { status: "invalid", message: paymentMessage };
  }

  const loan = await loanRepository.insertLoan(
    organizationId,
    String(employee._id),
    input.amount,
    LOAN_INSTALLMENT_MONTHS,
    monthlyInstallment,
    loanDate
  );

  // Every payment of a previous loan is saved as a collected installment, so
  // the pending page, the remaining amount and the last installment all work
  // from the same records.
  if (payments.length > 0) {
    await loanRepository.insertCollections(
      organizationId,
      String(loan._id),
      String(employee._id),
      payments
    );
  }

  return { status: "success", message: "Loan applied successfully", data: loan };
}

// The months an installment can be collected for: the month the loan was
// applied, then every month up to the current one. A future month is never in
// the list. A loan has only as many installments as installmentMonths.
function findCollectableMonths(appliedAt: Date, installmentMonths: number): CollectableMonth[] {
  const now = new Date();
  const months: CollectableMonth[] = [];

  let year = appliedAt.getFullYear();
  let month = appliedAt.getMonth() + 1;

  while (months.length < installmentMonths) {
    // Stop when this month is after the current month.
    if (year > now.getFullYear()) {
      break;
    }

    if (year === now.getFullYear() && month > now.getMonth() + 1) {
      break;
    }

    months.push({ year: year, month: month });

    // Go to the next month. After December comes January of the next year.
    month = month + 1;

    if (month > 12) {
      month = 1;
      year = year + 1;
    }
  }

  return months;
}

// The amount to collect for the next installment of a loan.
//
// It is the monthly installment, except for the LAST installment: that one is
// whatever is still left, so the rounding of the earlier installments (for
// example 83.33 x 11) never leaves a few paisas behind.
function installmentToCollect(
  loan: { monthlyInstallment: number; installmentMonths: number },
  collectedCount: number,
  remainingAmount: number
): number {
  const isLastInstallment = collectedCount + 1 >= loan.installmentMonths;

  if (isLastInstallment || remainingAmount < loan.monthlyInstallment) {
    return remainingAmount;
  }

  return loan.monthlyInstallment;
}

// "2026-11" is the text a month is compared as.
function monthKey(year: number, month: number): string {
  return year + "-" + month;
}

// The loan fields the helpers below read. A loan saved before the previous
// loans existed has no loanDate, so it can be missing.
interface LoanProgress {
  amount: number;
  monthlyInstallment: number;
  installmentMonths: number;
  createdAt: Date;
  loanDate?: Date;
}

// The day the months are counted from: the day the loan was taken.
function loanStartDate(loan: LoanProgress): Date {
  return loan.loanDate || loan.createdAt;
}

// The months that can still be collected: every month of the loan up to the
// current one, without the months that were already collected.
function findOpenMonths(
  loan: LoanProgress,
  collections: { year: number; month: number }[]
): CollectableMonth[] {
  const collectedKeys: string[] = [];

  for (const collection of collections) {
    collectedKeys.push(monthKey(collection.year, collection.month));
  }

  const openMonths: CollectableMonth[] = [];

  for (const item of findCollectableMonths(loanStartDate(loan), loan.installmentMonths)) {
    if (!collectedKeys.includes(monthKey(item.year, item.month))) {
      openMonths.push(item);
    }
  }

  return openMonths;
}

// Checks the payments of a previous loan. It gives back "" when everything is
// fine, otherwise the sentence to show.
//
// A payment is for one month of the loan (from the loan month up to the
// current month, at most 12 months), once per month, with an amount above 0.
// All payments together must stay below the loan: a loan that is already paid
// completely has nothing left to collect. At most 11 payments are allowed,
// because the 12th installment is always the full remaining amount.
function checkPreviousPayments(
  loanDate: Date,
  loanAmount: number,
  payments: PreviousPayment[]
): string {
  if (payments.length === 0) {
    return "";
  }

  if (payments.length > LOAN_INSTALLMENT_MONTHS - 1) {
    return "A previous loan can have at most " + (LOAN_INSTALLMENT_MONTHS - 1) + " payments";
  }

  const allowedKeys: string[] = [];

  for (const item of findCollectableMonths(loanDate, LOAN_INSTALLMENT_MONTHS)) {
    allowedKeys.push(monthKey(item.year, item.month));
  }

  const usedKeys: string[] = [];
  let total = 0;

  for (const payment of payments) {
    const key = monthKey(payment.year, payment.month);

    if (!allowedKeys.includes(key)) {
      return "A payment month must be between the loan month and the current month";
    }

    if (usedKeys.includes(key)) {
      return "A month can be added only once";
    }

    if (!(payment.amount > 0)) {
      return "Every payment must be greater than 0";
    }

    usedKeys.push(key);
    total = total + payment.amount;
  }

  if (Math.round(total * 100) / 100 >= loanAmount) {
    return "The payments must be less than the loan amount";
  }

  return "";
}

// The sum of the collected amounts, rounded to two decimals.
function sumCollections(collections: { amount: number }[]): number {
  let total = 0;

  for (const collection of collections) {
    total = total + collection.amount;
  }

  return Math.round(total * 100) / 100;
}

// GET /api/loans/pending
// The loans that still have an amount left to collect.
export async function getPendingLoans(organizationId: string): Promise<PendingLoanRow[]> {
  const loans = await loanRepository.findLoans(organizationId);
  const allCollections = await loanRepository.findCollectionsOfOrganization(organizationId);

  // Group the collections by loan, so each loan finds its own quickly.
  const collectionsByLoan: Record<string, { year: number; month: number; amount: number }[]> = {};

  for (const collection of allCollections) {
    const loanId = String(collection.loan);

    if (!collectionsByLoan[loanId]) {
      collectionsByLoan[loanId] = [];
    }

    collectionsByLoan[loanId].push(collection);
  }

  const rows: PendingLoanRow[] = [];

  for (const loan of loans) {
    const collections = collectionsByLoan[String(loan._id)] || [];
    const loanPaid = sumCollections(collections);
    const collectedCount = collections.length;
    const remainingAmount = Math.round((loan.amount - loanPaid) * 100) / 100;

    // A fully paid loan is not pending any more.
    if (remainingAmount <= 0) {
      continue;
    }

    let employee: PendingLoanRow["employee"] = null;

    if (loan.employee) {
      employee = {
        _id: String(loan.employee._id),
        name: loan.employee.name,
        designation: loan.employee.designation || "",
        photo: loan.employee.photo || "",
      };
    }

    rows.push({
      _id: String(loan._id),
      employee: employee,
      totalLoan: loan.amount,
      monthlyInstallment: loan.monthlyInstallment,
      installmentMonths: loan.installmentMonths,
      installmentToCollect: installmentToCollect(loan, collectedCount, remainingAmount),
      installmentsLeft: loan.installmentMonths - collectedCount,
      loanPaid: loanPaid,
      remainingAmount: remainingAmount,
      appliedAt: loanStartDate(loan),
      collectableMonths: findOpenMonths(loan, collections),
    });
  }

  return rows;
}

// POST /api/loans/:id/collect
// Save the installment of one month of one loan.
export async function collectInstallment(
  organizationId: string,
  loanId: string,
  input: CollectInput
): Promise<CollectResult> {
  // The organization id is part of the search, so nobody can collect on the
  // loan of another organization by guessing an id.
  const loan = await loanRepository.findLoanById(organizationId, loanId);

  if (!loan) {
    return { status: "not_found", message: "Loan not found" };
  }

  const collections = await loanRepository.findCollectionsOfLoan(String(loan._id));
  const collectedCount = collections.length;
  const remainingAmount = Math.round((loan.amount - sumCollections(collections)) * 100) / 100;

  if (remainingAmount <= 0) {
    return { status: "invalid", message: "This loan is already fully paid" };
  }

  // The month must be one of the months that can still be collected. Say
  // clearly why it is not, so the admin understands.
  const openMonths = findOpenMonths(loan, collections);
  const wantedKey = monthKey(input.year, input.month);
  const isOpen = openMonths.some((item) => monthKey(item.year, item.month) === wantedKey);

  if (!isOpen) {
    const now = new Date();
    const isFuture =
      input.year > now.getFullYear() ||
      (input.year === now.getFullYear() && input.month > now.getMonth() + 1);

    if (isFuture) {
      return { status: "invalid", message: "You cannot collect the installment of a future month" };
    }

    const wasCollected = collections.some((item) => monthKey(item.year, item.month) === wantedKey);

    if (wasCollected) {
      return { status: "invalid", message: "The installment of this month is already collected" };
    }

    return { status: "invalid", message: "This month is not an installment month of this loan" };
  }

  // The amount is the monthly installment unless the admin typed another
  // one: an employee can pay less or more in a month.
  let amount = installmentToCollect(loan, collectedCount, remainingAmount);

  if (input.amount !== undefined) {
    amount = Math.round(input.amount * 100) / 100;
  }

  if (amount <= 0) {
    return { status: "invalid", message: "The amount must be greater than 0" };
  }

  if (amount > remainingAmount) {
    return {
      status: "invalid",
      message: "The amount cannot be more than the remaining loan of PKR " + remainingAmount,
    };
  }

  // What is not paid this month (or is paid extra) moves to the LAST
  // installment. The last installment has no later month to move to, so it
  // must be the full remaining amount.
  const isLastInstallment = collectedCount + 1 >= loan.installmentMonths;

  if (isLastInstallment && amount !== remainingAmount) {
    return {
      status: "invalid",
      message: "The last installment must be the full remaining amount of PKR " + remainingAmount,
    };
  }

  try {
    await loanRepository.insertCollection(
      organizationId,
      String(loan._id),
      String(loan.employee),
      input.year,
      input.month,
      amount
    );
  } catch (error) {
    // The database refuses a second collection of the same month, even when
    // two requests arrive at the very same moment (error code 11000).
    const mongoError = error as { code?: number };

    if (mongoError.code === 11000) {
      return { status: "invalid", message: "The installment of this month is already collected" };
    }

    throw error;
  }

  return {
    status: "success",
    message: "Installment collected successfully",
    employeeId: String(loan.employee),
  };
}

// GET /api/loans/all
// Every loan of the organization, grouped by employee, with how much is paid,
// how much is left and when the loan ends.
export async function getAllLoans(organizationId: string): Promise<EmployeeLoanGroup[]> {
  const loans = await loanRepository.findLoans(organizationId);
  const allCollections = await loanRepository.findCollectionsOfOrganization(organizationId);

  // Put the collections in a lookup by loan id.
  const collectionsByLoan: Record<
    string,
    { year: number; month: number; amount: number; createdAt?: Date }[]
  > = {};

  for (const collection of allCollections) {
    const loanId = String(collection.loan);

    if (!collectionsByLoan[loanId]) {
      collectionsByLoan[loanId] = [];
    }

    collectionsByLoan[loanId].push(collection);
  }

  // One group per employee, found again by the employee id.
  const groupsByEmployee: Record<string, EmployeeLoanGroup> = {};
  const groups: EmployeeLoanGroup[] = [];

  for (const loan of loans) {
    const collections = collectionsByLoan[String(loan._id)] || [];
    const loanPaid = sumCollections(collections);
    const remainingAmount = Math.max(0, Math.round((loan.amount - loanPaid) * 100) / 100);
    const isCompleted = remainingAmount === 0;
    const startDate = loanStartDate(loan);

    // The last planned month is installmentMonths - 1 months after the first.
    const endIndex = startDate.getMonth() + loan.installmentMonths - 1;
    const expectedEnd = {
      year: startDate.getFullYear() + Math.floor(endIndex / 12),
      month: (endIndex % 12) + 1,
    };

    // A completed loan ended in the month of its latest collection.
    let completedMonth: LoanHistoryItem["completedMonth"] = null;

    if (isCompleted && collections.length > 0) {
      let latest = collections[0];

      for (const collection of collections) {
        const isLater =
          collection.year > latest.year ||
          (collection.year === latest.year && collection.month > latest.month);

        if (isLater) {
          latest = collection;
        }
      }

      completedMonth = { year: latest.year, month: latest.month };
    }

    let installmentsLeft = 0;

    if (!isCompleted) {
      installmentsLeft = Math.max(0, loan.installmentMonths - collections.length);
    }

    // The payments of this loan, the oldest month first.
    const payments: LoanPaymentItem[] = [];

    for (const collection of collections) {
      payments.push({
        year: collection.year,
        month: collection.month,
        amount: collection.amount,
        collectedAt: collection.createdAt || startDate,
      });
    }

    payments.sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month));

    const item: LoanHistoryItem = {
      _id: String(loan._id),
      totalLoan: loan.amount,
      monthlyInstallment: loan.monthlyInstallment,
      installmentMonths: loan.installmentMonths,
      loanDate: startDate,
      loanPaid: loanPaid,
      remainingAmount: remainingAmount,
      installmentsPaid: collections.length,
      installmentsLeft: installmentsLeft,
      status: isCompleted ? "completed" : "active",
      expectedEnd: expectedEnd,
      completedMonth: completedMonth,
      payments: payments,
    };

    const employeeId = loan.employee ? String(loan.employee._id) : "removed";
    let group = groupsByEmployee[employeeId];

    if (!group) {
      let employee: EmployeeLoanGroup["employee"] = null;

      if (loan.employee) {
        employee = {
          _id: employeeId,
          name: loan.employee.name,
          designation: loan.employee.designation || "",
          photo: loan.employee.photo || "",
        };
      }

      group = {
        employee: employee,
        totalLoan: 0,
        loanPaid: 0,
        remainingAmount: 0,
        activeLoans: 0,
        completedLoans: 0,
        loans: [],
      };
      groupsByEmployee[employeeId] = group;
      groups.push(group);
    }

    group.totalLoan = Math.round((group.totalLoan + item.totalLoan) * 100) / 100;
    group.loanPaid = Math.round((group.loanPaid + item.loanPaid) * 100) / 100;
    group.remainingAmount = Math.round((group.remainingAmount + item.remainingAmount) * 100) / 100;

    if (isCompleted) {
      group.completedLoans = group.completedLoans + 1;
    } else {
      group.activeLoans = group.activeLoans + 1;
    }

    group.loans.push(item);
  }

  // The loans came oldest first; show the newest loan on top.
  for (const group of groups) {
    group.loans.reverse();
  }

  return groups;
}

// The loans of ONE employee, for the loans section of the employee profile.
// It reuses getAllLoans, so the numbers are the same as on the Loans page.
// An employee who never took a loan gets null.
export async function getEmployeeLoans(
  organizationId: string,
  employeeId: string
): Promise<EmployeeLoanGroup | null> {
  const groups = await getAllLoans(organizationId);

  for (const group of groups) {
    if (group.employee && group.employee._id === employeeId) {
      return group;
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// The loan installment inside the monthly payroll
// ---------------------------------------------------------------------------
// The loans of one employee that have an installment to pay in the payroll
// month, oldest loan first. A loan is skipped when that month is already
// collected, is before the loan, is after the 12 installment months, or when
// the loan is paid completely.
export async function findLoanDuesForMonth(
  organizationId: string,
  employeeId: string,
  year: number,
  month: number
): Promise<LoanDue[]> {
  const loans = await loanRepository.findLoansOfEmployee(organizationId, employeeId);
  const dues: LoanDue[] = [];
  const wantedKey = monthKey(year, month);

  for (const loan of loans) {
    const collections = await loanRepository.findCollectionsOfLoan(String(loan._id));
    const remainingAmount = Math.round((loan.amount - sumCollections(collections)) * 100) / 100;

    if (remainingAmount <= 0) {
      continue;
    }

    const openMonths = findOpenMonths(loan, collections);
    const isOpen = openMonths.some((item) => monthKey(item.year, item.month) === wantedKey);

    if (!isOpen) {
      continue;
    }

    dues.push({
      loanId: String(loan._id),
      due: installmentToCollect(loan, collections.length, remainingAmount),
      remaining: remainingAmount,
      isLastInstallment: collections.length + 1 >= loan.installmentMonths,
    });
  }

  return dues;
}

// The loan amount that is taken from the payslip when the employee pays the
// full installment: the dues of all loans added together.
export function totalLoanDue(dues: LoanDue[]): number {
  let total = 0;

  for (const item of dues) {
    total = total + item.due;
  }

  return Math.round(total * 100) / 100;
}

// Share the amount of the payslip between the loans.
//
// 1. Every loan gets its installment first, the oldest loan first, until the
//    amount is finished (so 5,000 of a 10,000 installment goes to the first
//    loan).
// 2. If the amount is MORE than the installments, the extra goes to the loans
//    that still have something left.
// 3. A loan on its last installment must be paid completely, or not at all,
//    because there is no later month to move the difference to.
export function splitLoanPayment(dues: LoanDue[], amount: number): LoanPaymentSplit {
  const payments: { loanId: string; amount: number }[] = [];
  let left = Math.round(amount * 100) / 100;

  // Step 1: the installments.
  for (const item of dues) {
    let give = item.due;

    if (give > left) {
      give = left;
    }

    payments.push({ loanId: item.loanId, amount: give });
    left = Math.round((left - give) * 100) / 100;
  }

  // Step 2: the extra money.
  for (let index = 0; index < dues.length; index++) {
    if (left <= 0) {
      break;
    }

    let extra = Math.round((dues[index].remaining - payments[index].amount) * 100) / 100;

    if (extra > left) {
      extra = left;
    }

    payments[index].amount = Math.round((payments[index].amount + extra) * 100) / 100;
    left = Math.round((left - extra) * 100) / 100;
  }

  if (left > 0) {
    return { message: "The loan amount is more than the remaining loan", payments: [] };
  }

  // Step 3: the last installment rule.
  for (let index = 0; index < dues.length; index++) {
    const given = payments[index].amount;

    if (dues[index].isLastInstallment && given > 0 && given !== dues[index].remaining) {
      return {
        message:
          "A loan is on its last installment, so it must be paid completely (PKR " +
          dues[index].remaining +
          ") or not at all",
        payments: [],
      };
    }
  }

  // A loan that gets nothing is not collected this month.
  const paidLoans = payments.filter((item) => item.amount > 0);

  return { message: "", payments: paidLoans };
}

// Save the loan installments of a payslip as collected installments, so the
// Pending Installments page and the loan history show them too.
export async function collectLoanPayments(
  organizationId: string,
  employeeId: string,
  year: number,
  month: number,
  payments: { loanId: string; amount: number }[]
): Promise<void> {
  for (const payment of payments) {
    await loanRepository.insertCollection(
      organizationId,
      payment.loanId,
      employeeId,
      year,
      month,
      payment.amount
    );
  }
}

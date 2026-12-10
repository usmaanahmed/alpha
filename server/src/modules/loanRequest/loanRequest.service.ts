// The business rules of the loan requests an employee sends.
import mongoose from "mongoose";
import * as loanRequestRepository from "./loanRequest.repository.js";
import * as loanRepository from "../loan/loan.repository.js";
import * as carCompanyService from "../carCompany/carCompany.service.js";
import {
  LOAN_INSTALLMENT_MONTHS,
  loanLimitOfRole,
  loanLimitMessage,
} from "../loan/loan.service.js";
import type {
  LoanRequestInput,
  LoanRequestResult,
  LoanRequestRow,
  LoanRequestRules,
  MyLoanRequestsResult,
} from "./loanRequest.types.js";

import {
  MAX_CAR_LOAN_MONTHS,
  isManager,
  roundMoney,
  splitCarLoan,
} from "../../utils/carLoan.util.js";

// A used car can be at most this many years older than the current year.
const MAX_USED_CAR_AGE = 5;

function rulesOf(roleName: string): LoanRequestRules {
  return {
    roleName: roleName,
    maxLoanAmount: loanLimitOfRole(roleName),
    installmentMonths: LOAN_INSTALLMENT_MONTHS,
    canApplyCarLoan: isManager(roleName),
    maxCarLoanMonths: MAX_CAR_LOAN_MONTHS,
  };
}

// Turn a saved request into the row the screens read.
function toRow(request: any): LoanRequestRow {
  let employee: LoanRequestRow["employee"] = null;

  // The request is read with its employee filled in (an object) or only as an
  // id (when we read the requests of one employee).
  if (request.employee && request.employee.name) {
    employee = {
      _id: String(request.employee._id),
      name: request.employee.name,
      designation: request.employee.designation || "",
      photo: request.employee.photo || "",
      roleName: request.employee.role ? request.employee.role.name : "",
    };
  }

  return {
    _id: String(request._id),
    employee: employee,
    loanType: request.loanType || "normal",
    amount: request.amount,
    reason: request.reason || "",
    months: request.months,
    carName: request.carName || "",
    carCompany: request.carCompany || "",
    carCondition: request.carCondition || "",
    carModelYear: request.carModelYear || 0,
    carCc: request.carCc || 0,
    downPayment: request.downPayment || 0,
    employeeDownPayment: request.employeeDownPayment || 0,
    companyDownPayment: request.companyDownPayment || 0,
    financedAmount: request.financedAmount || 0,
    employeeFinancedAmount: request.employeeFinancedAmount || 0,
    companyFinancedAmount: request.companyFinancedAmount || 0,
    companyMonthly: request.companyMonthly || 0,
    downPaymentPercent: request.downPaymentPercent || 0,
    downPaymentStatus: request.downPaymentStatus || "none",
    downPaymentPaidAt: request.downPaymentPaidAt || null,
    downPaymentPaidByName: request.downPaymentPaidByName || "",
    employeeMonthly: request.employeeMonthly || 0,
    status: request.status,
    decisionNote: request.decisionNote || "",
    decidedAt: request.decidedAt || null,
    decidedByName: request.decidedByName || "",
    createdAt: request.createdAt,
  };
}

// GET /api/loan-requests/mine
export async function getMyRequests(
  organizationId: string,
  employeeId: string
): Promise<MyLoanRequestsResult> {
  const employee = await loanRequestRepository.findActiveEmployee(organizationId, employeeId);
  const roleName = employee && employee.role ? employee.role.name : "";

  const requests = await loanRequestRepository.findRequestsOfEmployee(organizationId, employeeId);

  return {
    rules: rulesOf(roleName),
    requests: requests.map((request) => toRow(request)),
  };
}

// GET /api/loan-requests
export async function getAllRequests(organizationId: string): Promise<LoanRequestRow[]> {
  const requests = await loanRequestRepository.findAllRequests(organizationId);
  return requests.map((request) => toRow(request));
}

// POST /api/loan-requests
// An employee asks for a loan. It waits as "pending" until somebody answers.
export async function createRequest(
  organizationId: string,
  employeeId: string,
  input: LoanRequestInput
) {
  const employee = await loanRequestRepository.findActiveEmployee(organizationId, employeeId);

  if (!employee) {
    return { status: "invalid" as const, message: "Your employee account was not found" };
  }

  const roleName = employee.role ? employee.role.name : "";

  // The reason is required (the validator checks it too).
  const reason = input.reason ? input.reason.trim() : "";

  if (reason === "") {
    return { status: "invalid" as const, message: "Please write the reason for the loan" };
  }

  let data: Record<string, unknown> = {};

  if (input.loanType === "car") {
    // ---- Car loan: managers only, at most 5 years ----
    if (!isManager(roleName)) {
      return { status: "invalid" as const, message: "Only a Manager can apply for a car loan" };
    }

    // The car details are all required.
    const carName = input.carName ? input.carName.trim() : "";
    const carCompany = input.carCompany ? input.carCompany.trim() : "";
    const carCc = input.carCc || 0;

    if (carName === "") {
      return { status: "invalid" as const, message: "Please write the car name" };
    }

    if (carCompany === "") {
      return { status: "invalid" as const, message: "Please choose the car company" };
    }

    if (input.carCondition !== "new" && input.carCondition !== "used") {
      return { status: "invalid" as const, message: "Please choose brand new or used" };
    }

    if (carCc <= 0 || carCc > 10000) {
      return { status: "invalid" as const, message: "Please write a valid CC (for example 1300)" };
    }

    // Brand new: the model is this year. Used: this year or up to 5 years back.
    const thisYear = new Date().getFullYear();
    let carModelYear = thisYear;

    if (input.carCondition === "used") {
      carModelYear = input.carModelYear || 0;

      if (carModelYear < thisYear - MAX_USED_CAR_AGE || carModelYear > thisYear) {
        return {
          status: "invalid" as const,
          message:
            "A used car model must be between " + (thisYear - MAX_USED_CAR_AGE) + " and " + thisYear,
        };
      }
    }

    // Save the company in the list, so the next manager can pick it.
    await carCompanyService.addCompany(organizationId, carCompany);

    // Always 60 months. The down payment and the installment are NOT counted
    // now: the person who approves types the down payment percent, and the
    // split is counted at that moment (see answerRequest).
    const months = MAX_CAR_LOAN_MONTHS;

    data = {
      loanType: "car",
      amount: roundMoney(input.amount),
      months: months,
      carName: carName,
      carCompany: carCompany,
      carCondition: input.carCondition,
      carModelYear: carModelYear,
      carCc: carCc,
      employeeMonthly: 0,
    };
  } else {
    // ---- Normal loan: the limit of the role, always 12 months ----
    if (input.amount > loanLimitOfRole(roleName)) {
      return { status: "invalid" as const, message: loanLimitMessage(roleName) };
    }

    const amount = roundMoney(input.amount);

    data = {
      loanType: "normal",
      amount: amount,
      months: LOAN_INSTALLMENT_MONTHS,
      employeeMonthly: roundMoney(amount / LOAN_INSTALLMENT_MONTHS),
    };
  }

  const request = await loanRequestRepository.insertRequest({
    ...data,
    reason: reason,
    organization: organizationId,
    employee: employeeId,
  });

  return {
    status: "success" as const,
    message: "Your loan request was sent",
    employeeName: employee.name,
    loanType: request.loanType,
  };
}

// PATCH /api/loan-requests/:id/approve and /reject
//
// Approving makes the real loan, so from that day the installments show up
// in the loan pages and in the payroll. Rejecting only closes the request and
// keeps the reason for the employee to read.
export async function answerRequest(
  organizationId: string,
  requestId: string,
  decision: "approved" | "rejected",
  decisionNote: string,
  decidedByName: string,
  downPaymentPercent: number | undefined
): Promise<LoanRequestResult & { employeeId?: string; loanType?: string }> {
  const note = decisionNote.trim();

  if (decision === "rejected" && note === "") {
    return { status: "invalid", message: "Please write the reason of the rejection" };
  }

  if (!mongoose.isValidObjectId(requestId)) {
    return { status: "not_found", message: "Loan request not found" };
  }

  const request = await loanRequestRepository.findRequestById(organizationId, requestId);

  if (!request) {
    return { status: "not_found", message: "Loan request not found" };
  }

  if (request.status !== "pending") {
    return { status: "invalid", message: "This request was already answered" };
  }

  const employeeId = request.employee ? String(request.employee._id) : "";

  // The limit is checked again at approval: the role of the employee may have
  // changed since the request was sent.
  if (decision === "approved") {
    const employee = await loanRequestRepository.findActiveEmployee(organizationId, employeeId);

    if (!employee) {
      return { status: "invalid", message: "This employee is not active any more" };
    }

    const roleName = employee.role ? employee.role.name : "";

    if (request.loanType === "car" && !isManager(roleName)) {
      return { status: "invalid", message: "Only a Manager can have a car loan" };
    }

    if (request.loanType !== "car" && request.amount > loanLimitOfRole(roleName)) {
      return { status: "invalid", message: loanLimitMessage(roleName) };
    }
  }

  // What the approval of a car loan adds to the request: the split counted from
  // the percent that was typed. A normal loan or a rejection adds nothing.
  let extraFields: Record<string, unknown> = {};

  // The numbers that make the real loan (a normal loan uses the request as it is).
  let loanAmount = request.amount;
  let monthlyAmount = request.employeeMonthly;

  if (decision === "approved" && request.loanType === "car") {
    const percent = downPaymentPercent || 0;

    if (percent <= 0 || percent >= 100) {
      return {
        status: "invalid",
        message: "Please write the down payment percent (more than 0 and less than 100)",
      };
    }

    const downPayment = roundMoney((request.amount * percent) / 100);
    const split = splitCarLoan(request.amount, downPayment, request.months);

    extraFields = {
      ...split,
      downPaymentPercent: percent,
      // Not taken from the salary: it waits until the organization marks it paid.
      downPaymentStatus: "pending",
    };

    // Only the half of the financed amount that belongs to the employee is a
    // loan that the employee pays back from the payslip.
    loanAmount = split.employeeFinancedAmount;
    monthlyAmount = split.employeeMonthly;
  }

  // Close the request first. If somebody else answered at the same moment,
  // this returns null and we stop, so one request can never make two loans.
  const answered = await loanRequestRepository.answerPendingRequest(
    organizationId,
    requestId,
    decision,
    note,
    decidedByName,
    extraFields
  );

  if (!answered) {
    return { status: "invalid", message: "This request was already answered" };
  }

  if (decision === "approved") {
    try {
      const loan = await loanRepository.insertLoan(
        organizationId,
        employeeId,
        loanAmount,
        request.months,
        monthlyAmount,
        // The installments are counted from the day of the approval.
        new Date()
      );

      await loanRequestRepository.saveLoanOfRequest(requestId, String(loan._id));
    } catch (error) {
      // No loan was made, so the request goes back to waiting.
      await loanRequestRepository.reopenRequest(requestId);
      throw error;
    }
  }

  const word = decision === "approved" ? "approved" : "rejected";

  return {
    status: "success",
    message: "The loan request was " + word,
    employeeId: employeeId,
    loanType: request.loanType,
  };
}

// PATCH /api/loan-requests/:id/down-payment-paid
//
// The company paid the down payment of the car. The money is not taken from
// the payslip, so this only records that it is done.
export async function markDownPaymentPaid(
  organizationId: string,
  requestId: string,
  paidByName: string
): Promise<LoanRequestResult & { employeeId?: string }> {
  if (!mongoose.isValidObjectId(requestId)) {
    return { status: "not_found", message: "Loan request not found" };
  }

  const request = await loanRequestRepository.findRequestById(organizationId, requestId);

  if (!request) {
    return { status: "not_found", message: "Loan request not found" };
  }

  if (request.downPaymentStatus !== "pending") {
    return { status: "invalid", message: "This down payment is not waiting to be paid" };
  }

  const updated = await loanRequestRepository.markDownPaymentPaidIfPending(
    organizationId,
    requestId,
    paidByName
  );

  if (!updated) {
    return { status: "invalid", message: "This down payment was already marked as paid" };
  }

  return {
    status: "success",
    message: "The down payment was marked as paid",
    employeeId: request.employee ? String(request.employee._id) : "",
  };
}

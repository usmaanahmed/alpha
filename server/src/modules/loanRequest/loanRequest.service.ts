// The business rules of the loan requests an employee sends.
import mongoose from "mongoose";
import * as loanRequestRepository from "./loanRequest.repository.js";
import * as loanRepository from "../loan/loan.repository.js";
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

// A car loan can run for 5 years at most.
export const MAX_CAR_LOAN_MONTHS = 60;

function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function isManager(roleName: string): boolean {
  return roleName.trim().toLowerCase() === "manager";
}

// The car loan is shared between the company and the employee, half and half:
//   - the down payment: 50% company, 50% employee,
//   - the rest of the price (financed amount) is paid in monthly installments,
//     and every installment is again 50% company, 50% employee.
//
// Only the employee's half is a loan the employee pays back from the
// payslip, so that is the amount of the real Loan made on approval.
interface CarLoanSplit {
  downPayment: number;
  employeeDownPayment: number;
  companyDownPayment: number;
  financedAmount: number;
  employeeFinancedAmount: number;
  companyFinancedAmount: number;
  employeeMonthly: number;
  companyMonthly: number;
}

function splitCarLoan(carPrice: number, downPayment: number, months: number): CarLoanSplit {
  const financedAmount = roundMoney(carPrice - downPayment);

  // The employee takes the half, the company takes what is left, so the two
  // halves always add up to the exact total even with an odd paisa.
  const employeeDownPayment = roundMoney(downPayment / 2);
  const companyDownPayment = roundMoney(downPayment - employeeDownPayment);

  const employeeFinancedAmount = roundMoney(financedAmount / 2);
  const companyFinancedAmount = roundMoney(financedAmount - employeeFinancedAmount);

  const employeeMonthly = roundMoney(employeeFinancedAmount / months);
  const companyMonthly = roundMoney(companyFinancedAmount / months);

  return {
    downPayment: downPayment,
    employeeDownPayment: employeeDownPayment,
    companyDownPayment: companyDownPayment,
    financedAmount: financedAmount,
    employeeFinancedAmount: employeeFinancedAmount,
    companyFinancedAmount: companyFinancedAmount,
    employeeMonthly: employeeMonthly,
    companyMonthly: companyMonthly,
  };
}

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
    months: request.months,
    reason: request.reason || "",
    downPayment: request.downPayment || 0,
    employeeDownPayment: request.employeeDownPayment || 0,
    companyDownPayment: request.companyDownPayment || 0,
    financedAmount: request.financedAmount || 0,
    employeeFinancedAmount: request.employeeFinancedAmount || 0,
    companyFinancedAmount: request.companyFinancedAmount || 0,
    companyMonthly: request.companyMonthly || 0,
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
  const reason = (input.reason || "").trim();

  let data: Record<string, unknown> = {};

  if (input.loanType === "car") {
    // ---- Car loan: managers only, at most 5 years ----
    if (!isManager(roleName)) {
      return { status: "invalid" as const, message: "Only a Manager can apply for a car loan" };
    }

    const months = input.months || 0;

    if (months < 1 || months > MAX_CAR_LOAN_MONTHS) {
      return {
        status: "invalid" as const,
        message: "A car loan can be paid in 1 to " + MAX_CAR_LOAN_MONTHS + " months (5 years)",
      };
    }

    const downPayment = roundMoney(input.downPayment || 0);

    if (downPayment >= input.amount) {
      return {
        status: "invalid" as const,
        message: "The down payment must be less than the price of the car",
      };
    }

    const split = splitCarLoan(roundMoney(input.amount), downPayment, months);

    data = {
      loanType: "car",
      amount: roundMoney(input.amount),
      months: months,
      ...split,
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
    organization: organizationId,
    employee: employeeId,
    reason: reason,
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
  decidedByName: string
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

  // Close the request first. If somebody else answered at the same moment,
  // this returns null and we stop, so one request can never make two loans.
  const answered = await loanRequestRepository.answerPendingRequest(
    organizationId,
    requestId,
    decision,
    note,
    decidedByName
  );

  if (!answered) {
    return { status: "invalid", message: "This request was already answered" };
  }

  if (decision === "approved") {
    // A normal loan is the whole amount. A car loan is only the half of the
    // financed amount that belongs to the employee.
    let loanAmount = request.amount;

    if (request.loanType === "car") {
      loanAmount = request.employeeFinancedAmount;
    }

    try {
      const loan = await loanRepository.insertLoan(
        organizationId,
        employeeId,
        loanAmount,
        request.months,
        request.employeeMonthly,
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

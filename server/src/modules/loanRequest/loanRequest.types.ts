import type mongoose from "mongoose";

export type LoanRequestType = "normal" | "car";
// A car is "new" (brand new) or "used".
export type CarCondition = "new" | "used";
export type RequestStatus = "pending" | "approved" | "rejected";

// One saved loan request of an employee.
//
// A request is only a question. Nothing is paid back until it is approved:
// at that moment a real Loan is made from it (see loanRequest.service).
export interface LoanRequestDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  loanType: LoanRequestType;
  // A normal loan: the money asked for. A car loan: the price of the car.
  amount: number;
  // Why the employee needs the loan.
  reason: string;
  // In how many monthly installments the employee pays the loan back.
  months: number;

  // Only for a car loan: which car is bought.
  carName: string;
  carCompany: string;
  carCondition: CarCondition | "";
  carModelYear: number;
  carCc: number;

  // Only for a car loan. The car price is split between the company and the
  // employee: half of the down payment, half of the rest, half of every
  // monthly installment.
  downPayment: number;
  employeeDownPayment: number;
  companyDownPayment: number;
  // The part of the price that is paid in installments (price - down payment).
  financedAmount: number;
  employeeFinancedAmount: number;
  companyFinancedAmount: number;
  companyMonthly: number;

  // What the employee pays every month (taken from the payslip).
  employeeMonthly: number;

  status: RequestStatus;
  // The note of the person who answered. It is always written for a
  // rejection, and it is optional for an approval.
  decisionNote: string;
  decidedAt: Date | null;
  decidedByName: string;
  // The real loan that was made when the request was approved.
  loan: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

// What the "Apply for a loan" window of an employee sends.
export interface LoanRequestInput {
  loanType: LoanRequestType;
  amount: number;
  reason: string;
  // The car fields are only sent for a car loan.
  carName?: string;
  carCompany?: string;
  carCondition?: CarCondition;
  carModelYear?: number;
  carCc?: number;
}

// What the approve and reject buttons send.
export interface DecisionInput {
  decisionNote?: string;
}

// One request as the screens read it.
export interface LoanRequestRow {
  _id: string;
  employee: {
    _id: string;
    name: string;
    designation: string;
    photo: string;
    roleName: string;
  } | null;
  loanType: LoanRequestType;
  amount: number;
  reason: string;
  months: number;
  carName: string;
  carCompany: string;
  carCondition: CarCondition | "";
  carModelYear: number;
  carCc: number;
  downPayment: number;
  employeeDownPayment: number;
  companyDownPayment: number;
  financedAmount: number;
  employeeFinancedAmount: number;
  companyFinancedAmount: number;
  companyMonthly: number;
  employeeMonthly: number;
  status: RequestStatus;
  decisionNote: string;
  decidedAt: Date | null;
  decidedByName: string;
  createdAt: Date;
}

// What an employee may ask for, so the form can explain the rules.
export interface LoanRequestRules {
  roleName: string;
  // The most a normal loan can be, decided by the role.
  maxLoanAmount: number;
  // Normal loans are always paid in this many months.
  installmentMonths: number;
  // Only a manager can ask for a car loan.
  canApplyCarLoan: boolean;
  // A car loan is paid in at most this many months (5 years).
  maxCarLoanMonths: number;
}

export interface MyLoanRequestsResult {
  rules: LoanRequestRules;
  requests: LoanRequestRow[];
}

export interface LoanRequestResult {
  status: "success" | "invalid" | "not_found";
  message: string;
  data?: LoanRequestRow;
}

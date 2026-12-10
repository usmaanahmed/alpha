import type mongoose from "mongoose";

// One employee row of the "Apply Loan" page.
//
// grossSalary is null when the employee has no salary structure yet.
export interface LoanEmployeeRow {
  _id: string;
  name: string;
  email: string;
  designation: string;
  photo: string;
  roleName: string;
  grossSalary: number | null;
  // The most this employee can borrow, decided by the role (see loan.service).
  maxLoanAmount: number;
  // The sentence to show when the amount is over the limit.
  limitMessage: string;
  // Only a Manager can have a car loan.
  canApplyCarLoan: boolean;
}

// What GET /api/loans/employees sends back.
export interface LoanEmployeesResult {
  employees: LoanEmployeeRow[];
  // The loan is paid back in this many equal monthly installments.
  installmentMonths: number;
}

// What the "Apply Loan" window sends.
export interface LoanInput {
  employeeId: string;
  // A normal loan: the money asked for. A car loan: the price of the car.
  amount: number;
  loanType?: "normal" | "car";
  // Only for a loan from before this software: the day the loan was taken
  // ("2026-03-15") and the payments already made, month by month.
  loanDate?: string;
  payments?: PreviousPayment[];
}

// One payment of a previous loan: the month it was paid for and the PKR paid.
// month is 1 for January.
export interface PreviousPayment {
  year: number;
  month: number;
  amount: number;
}

// One saved loan. createdAt is the moment the loan was applied for.
export interface LoanDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  amount: number;
  installmentMonths: number;
  monthlyInstallment: number;
  loanDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoanResult {
  status: "success" | "invalid";
  message: string;
  data?: LoanDocument;
}

// A month the admin may collect an installment for.
export interface CollectableMonth {
  year: number;
  // 1 is January, 12 is December.
  month: number;
}

// One loan on the "Pending Installments" page.
export interface PendingLoanRow {
  _id: string;
  employee: {
    _id: string;
    name: string;
    designation: string;
    photo: string;
  } | null;
  totalLoan: number;
  monthlyInstallment: number;
  installmentMonths: number;
  // What the next collection takes: the monthly installment, or whatever is
  // left for the last installment.
  installmentToCollect: number;
  // How many installments are not collected yet, this one included. When it
  // is 1, this is the last installment.
  installmentsLeft: number;
  // The sum of the installments collected so far.
  loanPaid: number;
  remainingAmount: number;
  appliedAt: Date;
  // The months an installment can still be collected for: from the month the
  // loan was applied up to the current month, never a future month, and
  // without the months already collected. The last one is the month to
  // choose by default.
  collectableMonths: CollectableMonth[];
}

// One collected installment.
export interface LoanCollectionDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  loan: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  year: number;
  month: number;
  amount: number;
  createdAt: Date;
  updatedAt: Date;
}

// What the "Loan Collection" window sends: the month to collect.
export interface CollectInput {
  year: number;
  month: number;
  // Optional: the monthly installment is used when it is missing.
  amount?: number;
}

export interface CollectResult {
  status: "success" | "invalid" | "not_found";
  message: string;
  // The employee whose installment was collected, so the controller can tell them.
  employeeId?: string;
}

// A month shown as text on the loans page. month is 1 for January.
export interface LoanMonth {
  year: number;
  month: number;
}

// One payment (collected installment) of a loan.
export interface LoanPaymentItem {
  year: number;
  month: number;
  amount: number;
  // The moment the installment was collected.
  collectedAt: Date;
}

// One loan inside an employee row of the "Loans" page.
export interface LoanHistoryItem {
  _id: string;
  totalLoan: number;
  monthlyInstallment: number;
  installmentMonths: number;
  // The day the loan was taken.
  loanDate: Date;
  loanPaid: number;
  remainingAmount: number;
  // How many installments are collected, and how many are still to collect.
  installmentsPaid: number;
  installmentsLeft: number;
  status: "active" | "completed";
  // The month the last installment is planned for (loan month + 11).
  expectedEnd: LoanMonth;
  // The month of the last collected installment. Only a completed loan has it.
  completedMonth: LoanMonth | null;
  // Every payment of this loan, oldest month first.
  payments: LoanPaymentItem[];
}

// One employee row of the "Loans" page: the employee with all of the loans.
export interface EmployeeLoanGroup {
  employee: {
    _id: string;
    name: string;
    designation: string;
    photo: string;
  } | null;
  totalLoan: number;
  loanPaid: number;
  remainingAmount: number;
  activeLoans: number;
  completedLoans: number;
  // Newest loan first.
  loans: LoanHistoryItem[];
}

// ---------------------------------------------------------------------------
// The loan installment taken from a monthly payslip
// ---------------------------------------------------------------------------
// One loan of an employee that has an installment to pay in a payroll month.
export interface LoanDue {
  loanId: string;
  // The installment of this month (the normal installment, or what is left
  // when it is the last one).
  due: number;
  // What is still unpaid of the loan.
  remaining: number;
  // The last installment must always be paid completely.
  isLastInstallment: boolean;
}

// How a payslip loan amount is shared between the loans of the employee.
export interface LoanPaymentSplit {
  // "" when everything is fine, otherwise the sentence to show.
  message: string;
  payments: { loanId: string; amount: number }[];
}

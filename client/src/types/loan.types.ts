// One employee row of the "Apply Loan" page, as the server sends it.
// grossSalary is null when the employee has no salary structure yet.
export interface LoanEmployee {
  _id: string;
  name: string;
  email: string;
  designation: string;
  photo: string;
  roleName: string;
  grossSalary: number | null;
  // The most this employee can borrow. The server decides it from the role.
  maxLoanAmount: number;
  // The sentence to show when the amount is over the limit.
  limitMessage: string;
  // Only a Manager can have a car loan.
  canApplyCarLoan: boolean;
}

export interface LoanEmployeesResponse {
  employees: LoanEmployee[];
  // The loan is paid back in this many equal monthly installments.
  installmentMonths: number;
}

// A month an installment can be collected for. month is 1 for January.
export interface CollectableMonth {
  year: number;
  month: number;
}

// One loan on the "Pending Installments" page.
export interface PendingLoan {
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
  // What the next collection takes (the last installment takes what is left).
  installmentToCollect: number;
  // How many installments are not collected yet, this one included. When it
  // is 1, this is the last installment.
  installmentsLeft: number;
  loanPaid: number;
  remainingAmount: number;
  appliedAt: string;
  // The months that can still be collected: from the month the loan was
  // applied up to the current month, without the months already collected.
  // A future month is never in the list, and the last one is the default.
  collectableMonths: CollectableMonth[];
}

// The months of a loan, from the month of the day it was taken ("2026-03-15")
// up to the current month. A loan has at most installmentMonths of them, and
// a future month is never in the list. It is the same rule the server uses.
export function listLoanMonths(loanDate: string, installmentMonths: number): CollectableMonth[] {
  const now = new Date();
  const months: CollectableMonth[] = [];

  // Read the year and the month from the text, so the time zone of the
  // browser cannot move the day.
  const parts = loanDate.split("-");
  let year = Number(parts[0]);
  let month = Number(parts[1]);

  if (isNaN(year) || isNaN(month)) {
    return months;
  }

  while (months.length < installmentMonths) {
    if (year > now.getFullYear()) {
      break;
    }

    if (year === now.getFullYear() && month > now.getMonth() + 1) {
      break;
    }

    months.push({ year: year, month: month });

    // After December comes January of the next year.
    month = month + 1;

    if (month > 12) {
      month = 1;
      year = year + 1;
    }
  }

  return months;
}

// A month shown as text. month is 1 for January.
export interface LoanMonth {
  year: number
  month: number
}

// One payment (collected installment) of a loan.
export interface LoanPayment {
  year: number
  month: number
  amount: number
  collectedAt: string
}

// One loan inside an employee row of the "Loans" page.
export interface LoanHistoryItem {
  _id: string
  totalLoan: number
  monthlyInstallment: number
  installmentMonths: number
  loanDate: string
  loanPaid: number
  remainingAmount: number
  installmentsPaid: number
  installmentsLeft: number
  status: 'active' | 'completed'
  // The month the last installment is planned for.
  expectedEnd: LoanMonth
  // The month the loan was fully paid. Only a completed loan has it.
  completedMonth: LoanMonth | null
  // Every payment of the loan, oldest month first.
  payments: LoanPayment[]
}

// One employee row of the "Loans" page, with all of the loans of the employee.
export interface EmployeeLoanGroup {
  employee: {
    _id: string
    name: string
    designation: string
    photo: string
  } | null
  totalLoan: number
  loanPaid: number
  remainingAmount: number
  activeLoans: number
  completedLoans: number
  loans: LoanHistoryItem[]
}

// { year: 2026, month: 3 } -> "Mar 2026"
export function formatLoanMonth(value: LoanMonth | null) {
  if (!value) {
    return '-'
  }

  const date = new Date(value.year, value.month - 1, 1)

  return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
}

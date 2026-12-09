// The car loan maths, shared by the loan requests (an employee asks) and the
// Apply Loan window (an admin applies for an employee).

// A car loan is always paid in 5 years (60 months).
export const MAX_CAR_LOAN_MONTHS = 60;

// The person only types the car price. The down payment is this part of the
// price, and the system works out the rest.
export const CAR_DOWN_PAYMENT_PERCENT = 50;

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

// Only a Manager can have a car loan.
export function isManager(roleName: string): boolean {
  return roleName.trim().toLowerCase() === "manager";
}

// The car loan is shared between the company and the employee, half and half:
//   - the down payment: 50% company, 50% employee,
//   - the rest of the price (financed amount) is paid in monthly installments,
//     and every installment is again 50% company, 50% employee.
//
// Only the employee's half is a loan the employee pays back from the
// payslip, so that is the amount of the real Loan that is made.
export interface CarLoanSplit {
  downPayment: number;
  employeeDownPayment: number;
  companyDownPayment: number;
  financedAmount: number;
  employeeFinancedAmount: number;
  companyFinancedAmount: number;
  employeeMonthly: number;
  companyMonthly: number;
}

export function splitCarLoan(carPrice: number, downPayment: number, months: number): CarLoanSplit {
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

// The split of a car price with the fixed down payment and the 60 months.
export function splitCarPrice(carPrice: number): CarLoanSplit {
  const price = roundMoney(carPrice);
  const downPayment = roundMoney((price * CAR_DOWN_PAYMENT_PERCENT) / 100);

  return splitCarLoan(price, downPayment, MAX_CAR_LOAN_MONTHS);
}

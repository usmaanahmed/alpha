import type { RequestStatus } from '@/types/request.types'

export type LoanRequestType = 'normal' | 'car'

// The down payment of an approved car loan: 'none' until the approval, then
// 'pending' until the organization marks it as paid.
export type DownPaymentStatus = 'none' | 'pending' | 'paid'

// A car is brand new or used.
export type CarCondition = 'new' | 'used'

// A used car can be at most this many years older than the current year.
export const MAX_USED_CAR_AGE = 5

// One car company of the organization's list.
export interface CarCompany {
  _id: string
  name: string
}

// One loan request, as the server sends it.
export interface LoanRequest {
  _id: string
  employee: {
    _id: string
    name: string
    designation: string
    photo: string
    roleName: string
  } | null
  loanType: LoanRequestType
  // A normal loan: the money asked for. A car loan: the price of the car.
  amount: number
  // Why the employee needs the loan.
  reason: string
  months: number
  // Only for a car loan.
  carName: string
  carCompany: string
  carCondition: CarCondition | ''
  carModelYear: number
  carCc: number
  downPayment: number
  employeeDownPayment: number
  companyDownPayment: number
  financedAmount: number
  employeeFinancedAmount: number
  companyFinancedAmount: number
  companyMonthly: number
  // The percent the approver typed. 0 until a car loan is approved.
  downPaymentPercent: number
  downPaymentStatus: DownPaymentStatus
  downPaymentPaidAt: string | null
  downPaymentPaidByName: string
  employeeMonthly: number
  status: RequestStatus
  decisionNote: string
  decidedAt: string | null
  decidedByName: string
  createdAt: string
}

// What the employee is allowed to ask for.
export interface LoanRequestRules {
  roleName: string
  maxLoanAmount: number
  installmentMonths: number
  canApplyCarLoan: boolean
  maxCarLoanMonths: number
}

export interface MyLoanRequestsResponse {
  rules: LoanRequestRules
  requests: LoanRequest[]
}

// How a car loan is shared between the company and the employee. It is the
// same maths the server does, so the form can show the split while the
// employee types. The server counts it again and its answer is the one kept.
export interface CarLoanSplit {
  downPayment: number
  financedAmount: number
  employeeDownPayment: number
  companyDownPayment: number
  employeeFinancedAmount: number
  companyFinancedAmount: number
  employeeMonthly: number
  companyMonthly: number
}

function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100
}

// The manager only types the car price. The down payment is this part of it,
// and the car is always paid in this many months (same numbers as the server).
export const CAR_DOWN_PAYMENT_PERCENT = 50
export const CAR_LOAN_MONTHS = 60

export function splitCarLoan(carPrice: number, downPayment: number, months: number): CarLoanSplit {
  const financedAmount = roundMoney(carPrice - downPayment)
  const employeeDownPayment = roundMoney(downPayment / 2)
  const companyDownPayment = roundMoney(downPayment - employeeDownPayment)
  const employeeFinancedAmount = roundMoney(financedAmount / 2)
  const companyFinancedAmount = roundMoney(financedAmount - employeeFinancedAmount)

  return {
    downPayment: downPayment,
    financedAmount: financedAmount,
    employeeDownPayment: employeeDownPayment,
    companyDownPayment: companyDownPayment,
    employeeFinancedAmount: employeeFinancedAmount,
    companyFinancedAmount: companyFinancedAmount,
    employeeMonthly: months > 0 ? roundMoney(employeeFinancedAmount / months) : 0,
    companyMonthly: months > 0 ? roundMoney(companyFinancedAmount / months) : 0,
  }
}

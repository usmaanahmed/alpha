import type { RequestStatus } from '@/types/request.types'

export type LoanRequestType = 'normal' | 'car'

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
  months: number
  reason: string
  downPayment: number
  employeeDownPayment: number
  companyDownPayment: number
  financedAmount: number
  employeeFinancedAmount: number
  companyFinancedAmount: number
  companyMonthly: number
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

export function splitCarLoan(carPrice: number, downPayment: number, months: number): CarLoanSplit {
  const financedAmount = roundMoney(carPrice - downPayment)
  const employeeDownPayment = roundMoney(downPayment / 2)
  const companyDownPayment = roundMoney(downPayment - employeeDownPayment)
  const employeeFinancedAmount = roundMoney(financedAmount / 2)
  const companyFinancedAmount = roundMoney(financedAmount - employeeFinancedAmount)

  return {
    financedAmount: financedAmount,
    employeeDownPayment: employeeDownPayment,
    companyDownPayment: companyDownPayment,
    employeeFinancedAmount: employeeFinancedAmount,
    companyFinancedAmount: companyFinancedAmount,
    employeeMonthly: months > 0 ? roundMoney(employeeFinancedAmount / months) : 0,
    companyMonthly: months > 0 ? roundMoney(companyFinancedAmount / months) : 0,
  }
}

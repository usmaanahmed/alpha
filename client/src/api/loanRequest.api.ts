import { axiosClient } from './axiosClient'
import type {
  LoanRequest,
  MyLoanRequestsResponse,
  LoanRequestType,
  CarCondition,
  CarCompany,
} from '@/types/loanRequest.types'

// My own loan requests and the rules of my role.
export async function getMyLoanRequestsRequest() {
  const response = await axiosClient.get('/loan-requests/mine')
  return response.data.data as MyLoanRequestsResponse
}

// Every loan request of the organization (for the people who answer them).
export async function getLoanRequestsRequest() {
  const response = await axiosClient.get('/loan-requests')
  return response.data.data as LoanRequest[]
}

export interface LoanRequestValues {
  loanType: LoanRequestType
  amount: number
  reason: string
  // Only sent for a car loan.
  carName?: string
  carCompany?: string
  carCondition?: CarCondition
  carModelYear?: number
  carCc?: number
}

// The car companies saved by the organization, and adding a new one.
export async function getCarCompaniesRequest() {
  const response = await axiosClient.get('/car-companies')
  return response.data.data as CarCompany[]
}

export async function addCarCompanyRequest(name: string) {
  const response = await axiosClient.post('/car-companies', { name: name })
  return response.data.data as CarCompany
}

export async function createLoanRequestRequest(values: LoanRequestValues) {
  const response = await axiosClient.post('/loan-requests', values)
  return response.data
}

// The reason is required when rejecting and optional when approving.
export async function answerLoanRequestRequest(input: {
  id: string
  decision: 'approve' | 'reject'
  decisionNote: string
  // Only when approving a car loan.
  downPaymentPercent?: number
}) {
  const response = await axiosClient.patch('/loan-requests/' + input.id + '/' + input.decision, {
    decisionNote: input.decisionNote,
    downPaymentPercent: input.downPaymentPercent,
  })
  return response.data
}

// The organization paid the down payment of an approved car loan.
export async function markDownPaymentPaidRequest(id: string) {
  const response = await axiosClient.patch('/loan-requests/' + id + '/down-payment-paid')
  return response.data
}

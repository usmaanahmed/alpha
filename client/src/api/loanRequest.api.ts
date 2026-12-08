import { axiosClient } from './axiosClient'
import type { LoanRequest, MyLoanRequestsResponse, LoanRequestType } from '@/types/loanRequest.types'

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
  // Only for a car loan.
  downPayment?: number
  months?: number
  reason?: string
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
}) {
  const response = await axiosClient.patch('/loan-requests/' + input.id + '/' + input.decision, {
    decisionNote: input.decisionNote,
  })
  return response.data
}

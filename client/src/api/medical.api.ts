import { axiosClient } from './axiosClient'
import type { MedicalClaim, MedicalEmployeesResponse, MyMedicalResponse } from '@/types/medical.types'

// The employees with the medical amount each of them has left this year.
export async function getMedicalEmployeesRequest() {
  const response = await axiosClient.get('/medical/employees')
  return response.data.data as MedicalEmployeesResponse
}

// What the "Apply Medical" window sends.
export interface MedicalValues {
  employeeId: string
  amount: number
  // The day of the treatment ("2026-12-04"). The server uses today when empty.
  claimDate?: string
  note?: string
  // The bills and reports. Can be an empty list.
  documents: File[]
}

// Save the medical claim of one employee.
// Files cannot go inside JSON, so this is a FormData. Every file is added
// under the same name "documents", which is how the server gets a list.
export async function createMedicalClaimRequest(values: MedicalValues, url = '/medical') {
  const formData = new FormData()

  formData.append('employeeId', values.employeeId)
  formData.append('amount', String(values.amount))
  formData.append('claimDate', values.claimDate || '')
  formData.append('note', values.note || '')
  values.documents.forEach((file) => formData.append('documents', file))

  const response = await axiosClient.post(url, formData)
  return response.data
}

// Every medical claim, newest first.
export async function getMedicalClaimsRequest() {
  const response = await axiosClient.get('/medical/claims')
  return response.data.data as MedicalClaim[]
}

// An employee applies for themselves. employeeId is not sent: the server
// uses the employee who is logged in.
export async function createMyMedicalClaimRequest(values: Omit<MedicalValues, 'employeeId'>) {
  return createMedicalClaimRequest({ ...values, employeeId: '' }, '/medical/mine')
}

// The limit and the claims of the employee who is logged in.
export async function getMyMedicalRequest() {
  const response = await axiosClient.get('/medical/mine')
  return response.data.data as MyMedicalResponse
}

// The limit and the claims of one employee, for the employee profile.
export async function getEmployeeMedicalRequest(employeeId: string) {
  const response = await axiosClient.get('/medical/employee/' + employeeId)
  return response.data.data as MyMedicalResponse
}

// Every claim, for the people who answer them.
export async function getMedicalRequestsRequest() {
  const response = await axiosClient.get('/medical/requests')
  return response.data.data as MedicalClaim[]
}

export async function answerMedicalRequestRequest(input: {
  id: string
  decision: 'approve' | 'reject'
  decisionNote: string
}) {
  const response = await axiosClient.patch('/medical/' + input.id + '/' + input.decision, {
    decisionNote: input.decisionNote,
  })
  return response.data
}

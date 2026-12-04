import { axiosClient } from './axiosClient'
import type { MedicalClaim, MedicalEmployeesResponse } from '@/types/medical.types'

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
}

// Save the medical claim of one employee.
export async function createMedicalClaimRequest(values: MedicalValues) {
  const response = await axiosClient.post('/medical', values)
  return response.data
}

// Every medical claim, newest first.
export async function getMedicalClaimsRequest() {
  const response = await axiosClient.get('/medical/claims')
  return response.data.data as MedicalClaim[]
}

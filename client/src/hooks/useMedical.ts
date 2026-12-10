import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getMedicalEmployeesRequest,
  createMedicalClaimRequest,
  getMedicalClaimsRequest,
  createMyMedicalClaimRequest,
  getMyMedicalRequest,
  getEmployeeMedicalRequest,
  getMedicalRequestsRequest,
  answerMedicalRequestRequest,
} from '@/api/medical.api'
import type { MedicalValues } from '@/api/medical.api'
import { getErrorMessage } from '@/api/axiosClient'

// The employees of the "Apply Medical" page.
export function useMedicalEmployees() {
  return useQuery({
    queryKey: ['medicalEmployees'],
    queryFn: getMedicalEmployeesRequest,
  })
}

// The claims of the "Medical Claims" page.
export function useMedicalClaims() {
  return useQuery({
    queryKey: ['medicalClaims'],
    queryFn: getMedicalClaimsRequest,
  })
}

// Save the medical claim an admin applied for.
export function useCreateMedicalClaim() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: MedicalValues) => createMedicalClaimRequest(values),
    onSuccess: () => {
      // The used and remaining amounts changed, so read the lists again.
      queryClient.invalidateQueries({ queryKey: ['medicalEmployees'] })
      queryClient.invalidateQueries({ queryKey: ['medicalClaims'] })
      toast.success('Medical facility applied successfully')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

// The limit and the claims of the employee who is logged in.
export function useMyMedical() {
  return useQuery({
    queryKey: ['myMedical'],
    queryFn: getMyMedicalRequest,
  })
}

// The medical limit and claims of one employee, for the employee profile.
export function useEmployeeMedical(employeeId: string) {
  return useQuery({
    queryKey: ['medicalEmployee', employeeId],
    queryFn: () => getEmployeeMedicalRequest(employeeId),
    enabled: employeeId !== '',
  })
}

// Every claim, for the people who answer them.
export function useMedicalRequests() {
  return useQuery({
    queryKey: ['medicalRequests'],
    queryFn: getMedicalRequestsRequest,
  })
}

// An employee applies for their own medical facility.
export function useCreateMyMedicalClaim() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: Omit<MedicalValues, 'employeeId'>) => createMyMedicalClaimRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myMedical'] })
      toast.success('Your medical request was sent')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

export function useAnswerMedicalRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: answerMedicalRequestRequest,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['medicalRequests'] })
      queryClient.invalidateQueries({ queryKey: ['medicalClaims'] })
      queryClient.invalidateQueries({ queryKey: ['medicalEmployees'] })
      toast.success(data.message)
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

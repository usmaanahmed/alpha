import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getMedicalEmployeesRequest,
  createMedicalClaimRequest,
  getMedicalClaimsRequest,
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

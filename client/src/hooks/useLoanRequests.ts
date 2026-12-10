import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getMyLoanRequestsRequest,
  getLoanRequestsRequest,
  createLoanRequestRequest,
  answerLoanRequestRequest,
  getCarCompaniesRequest,
  addCarCompanyRequest,
} from '@/api/loanRequest.api'
import { getErrorMessage } from '@/api/axiosClient'

export function useMyLoanRequests() {
  return useQuery({
    queryKey: ['myLoanRequests'],
    queryFn: getMyLoanRequestsRequest,
  })
}

// The requests of everybody. Only asked by a person who may answer them.
export function useLoanRequests() {
  return useQuery({
    queryKey: ['loanRequests'],
    queryFn: getLoanRequestsRequest,
  })
}

export function useCreateLoanRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createLoanRequestRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myLoanRequests'] })
      toast.success('Your loan request was sent')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

// The list of car companies for the car loan form.
export function useCarCompanies(isEnabled: boolean) {
  return useQuery({
    queryKey: ['carCompanies'],
    queryFn: getCarCompaniesRequest,
    enabled: isEnabled,
  })
}

export function useAddCarCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: addCarCompanyRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['carCompanies'] })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

export function useAnswerLoanRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: answerLoanRequestRequest,
    onSuccess: (data) => {
      // An approved request also made a real loan.
      queryClient.invalidateQueries({ queryKey: ['loanRequests'] })
      queryClient.invalidateQueries({ queryKey: ['pendingLoans'] })
      queryClient.invalidateQueries({ queryKey: ['allLoans'] })
      toast.success(data.message)
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getMyTaskRequestsRequest,
  getTaskRequestsRequest,
  createTaskRequestRequest,
  answerTaskRequestRequest,
} from '@/api/taskRequest.api'
import { getErrorMessage } from '@/api/axiosClient'

export function useMyTaskRequests() {
  return useQuery({
    queryKey: ['myTaskRequests'],
    queryFn: getMyTaskRequestsRequest,
  })
}

// The requests of other people. Only asked by somebody who may answer them.
export function useTaskRequests() {
  return useQuery({
    queryKey: ['taskRequests'],
    queryFn: getTaskRequestsRequest,
  })
}

export function useCreateTaskRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTaskRequestRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTaskRequests'] })
      toast.success('Your task request was sent')
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

export function useAnswerTaskRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: answerTaskRequestRequest,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['taskRequests'] })
      // An approved request also made a real task.
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      toast.success(data.message)
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })
}

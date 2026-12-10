import { axiosClient } from './axiosClient'
import type { TaskRequest } from '@/types/taskRequest.types'
import type { TaskPriority } from '@/types/task.types'

// My own task requests.
export async function getMyTaskRequestsRequest() {
  const response = await axiosClient.get('/task-requests/mine')
  return response.data.data as TaskRequest[]
}

// The requests I may answer (the organization, a manager, a team lead).
export async function getTaskRequestsRequest() {
  const response = await axiosClient.get('/task-requests')
  return response.data.data as TaskRequest[]
}

export interface TaskRequestValues {
  title: string
  description: string
  priority: TaskPriority
  dueDate: string
}

export async function createTaskRequestRequest(values: TaskRequestValues) {
  const response = await axiosClient.post('/task-requests', values)
  return response.data
}

// The reason is required when rejecting and optional when approving.
export async function answerTaskRequestRequest(input: {
  id: string
  decision: 'approve' | 'reject'
  decisionNote: string
}) {
  const response = await axiosClient.patch('/task-requests/' + input.id + '/' + input.decision, {
    decisionNote: input.decisionNote,
  })
  return response.data
}

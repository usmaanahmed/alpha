import type { RequestStatus } from '@/types/request.types'
import type { TaskPriority } from '@/types/task.types'

// One task request, as the server sends it.
export interface TaskRequest {
  _id: string
  employee: {
    _id: string
    name: string
    designation: string
    photo: string
    roleName: string
  } | null
  title: string
  description: string
  priority: TaskPriority
  dueDate: string | null
  status: RequestStatus
  decisionNote: string
  decidedAt: string | null
  decidedByName: string
  createdAt: string
}

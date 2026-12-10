import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getTaskTypesRequest,
  createTaskTypeRequest,
  deleteTaskTypeRequest,
} from "@/api/taskType.api";
import type { TaskTypeValues } from "@/api/taskType.api";
import { getErrorMessage } from "@/api/axiosClient";

// The task types of the organization, for the task form dropdown.
export function useTaskTypes(enabled: boolean = true) {
  return useQuery({
    queryKey: ["taskTypes"],
    queryFn: getTaskTypesRequest,
    enabled: enabled,
  });
}

export function useCreateTaskType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: TaskTypeValues) => createTaskTypeRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taskTypes"] });
      toast.success("Task type added");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteTaskType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTaskTypeRequest(id),
    onSuccess: () => {
      // The tasks that used this type lose it, so they are read again.
      queryClient.invalidateQueries({ queryKey: ["taskTypes"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Task type deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

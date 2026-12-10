import { axiosClient } from "./axiosClient";
import type { TaskTypeInfo } from "@/types/task.types";

// What the small "add task type" form sends.
export interface TaskTypeValues {
  name: string;
  icon: string;
  color: string;
}

export async function getTaskTypesRequest() {
  const response = await axiosClient.get("/task-types");
  return response.data.data as TaskTypeInfo[];
}

export async function createTaskTypeRequest(values: TaskTypeValues) {
  const response = await axiosClient.post("/task-types", values);
  return response.data;
}

export async function deleteTaskTypeRequest(id: string) {
  const response = await axiosClient.delete("/task-types/" + id);
  return response.data;
}

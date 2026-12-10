import type { TaskTypeInput } from "./taskType.types.js";
import { TaskTypeModel } from "./taskType.model.js";
import { Task } from "../task/task.model.js";

export async function findTaskTypes(organizationId: string) {
  return TaskTypeModel.find({ organization: organizationId }).sort({ name: 1 }).lean();
}

export async function findTaskTypeByName(organizationId: string, name: string) {
  return TaskTypeModel.findOne({ organization: organizationId, name: name });
}

export async function findTaskTypeById(organizationId: string, id: string) {
  return TaskTypeModel.findOne({ _id: id, organization: organizationId });
}

export async function insertTaskType(organizationId: string, input: TaskTypeInput) {
  return TaskTypeModel.create({
    organization: organizationId,
    name: input.name,
    icon: input.icon,
    color: input.color,
  });
}

// When a type is deleted, the tasks that used it simply become "no type".
export async function clearTypeFromTasks(taskTypeId: string) {
  await Task.updateMany({ taskType: taskTypeId }, { taskType: null });
}

export async function removeTaskType(taskTypeId: string) {
  await TaskTypeModel.deleteOne({ _id: taskTypeId });
}

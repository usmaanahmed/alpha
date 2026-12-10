import type { TaskTypeIds, TaskTypeInput } from "./taskType.types.js";
import * as repository from "./taskType.repository.js";
import type { ServiceActor } from "../../types/service.types.js";

// GET /api/task-types
export async function getAllTaskTypes(actor: ServiceActor) {
  const organizationId = String(actor.user?.organizationId);
  const types = await repository.findTaskTypes(organizationId);
  return {
    status: "success",
    data: types,
  };
}

// POST /api/task-types
export async function createTaskType(actor: ServiceActor, input: TaskTypeInput) {
  const organizationId = String(actor.user?.organizationId);
  const sameName = await repository.findTaskTypeByName(organizationId, input.name);
  if (sameName) {
    return {
      status: "invalid",
      message: "A task type with this name already exists",
    };
  }
  const created = await repository.insertTaskType(organizationId, input);
  return {
    status: "success",
    message: "Task type added",
    data: created,
  };
}

// DELETE /api/task-types/:id
export async function deleteTaskType(actor: ServiceActor, ids: TaskTypeIds) {
  const organizationId = String(actor.user?.organizationId);
  const found = await repository.findTaskTypeById(organizationId, ids.id);
  if (!found) {
    return {
      status: "not_found",
      message: "Task type not found",
    };
  }
  await repository.clearTypeFromTasks(String(found._id));
  await repository.removeTaskType(String(found._id));
  return {
    status: "success",
    message: "Task type deleted",
  };
}

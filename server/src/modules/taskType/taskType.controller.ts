import type { Request, Response } from "express";
import * as service from "./taskType.service.js";

export async function getAllTaskTypes(request: Request, response: Response) {
  const actor = {
    user: request.user,
    employee: null,
  };
  const result = await service.getAllTaskTypes(actor);
  return response.status(200).json({
    success: true,
    data: result.data,
  });
}

export async function createTaskType(request: Request, response: Response) {
  const actor = {
    user: request.user,
    employee: null,
  };
  const result = await service.createTaskType(actor, request.body);
  let statusCode = 201;
  if (result.status === "invalid") {
    statusCode = 400;
  }
  return response.status(statusCode).json({
    success: result.status === "success",
    message: result.message,
    data: result.data,
  });
}

export async function deleteTaskType(request: Request, response: Response) {
  const actor = {
    user: request.user,
    employee: null,
  };
  const ids = {
    id: String(request.params.id),
  };
  const result = await service.deleteTaskType(actor, ids);
  let statusCode = 200;
  if (result.status === "not_found") {
    statusCode = 404;
  }
  return response.status(statusCode).json({
    success: result.status === "success",
    message: result.message,
  });
}

import type { Request, Response } from "express";
import * as overviewService from "./employeeOverview.service.js";
import * as recordsService from "./employeeRecords.service.js";
import { getLoggedInEmployee, can } from "../../utils/currentUser.util.js";
import { getRequestSwitches, isModuleOn } from "../../utils/moduleAccess.util.js";
import { MODULES } from "../../config/modules.js";
import { PERMISSIONS } from "../../config/permissions.js";

// Turns a service answer into the usual { success, message, data } reply.
function sendResult(
  response: Response,
  result: { status: string; message?: string; data?: unknown },
  successCode: number,
) {
  let statusCode = successCode;
  if (result.status === "not_found") {
    statusCode = 404;
  }
  if (result.status === "invalid") {
    statusCode = 400;
  }
  return response.status(statusCode).json({
    success: result.status === "success",
    message: result.message,
    data: result.data,
  });
}

// GET /api/employees/:id/overview
export async function getEmployeeOverview(request: Request, response: Response) {
  const me = await getLoggedInEmployee(request);
  const actor = { user: request.user, employee: me };
  const ids = { id: String(request.params.id) };

  // On "My Profile" (/me/overview) the papers and notes are read only, even
  // for an employee who may edit other people: they belong to the organization.
  const isMyOwnProfile = request.path.startsWith("/me");

  // Salary is private: the salaries module must be on AND the person must
  // carry "salaries.view". The organization account (me === null) passes.
  // The one exception is the employee's own profile: everybody may see
  // their own salary there, without needing "salaries.view".
  const switches = await getRequestSwitches(request);
  let canSeePayroll = false;
  if (isModuleOn(switches, MODULES.SALARIES)) {
    if (isMyOwnProfile || can(me, PERMISSIONS.SALARIES_VIEW)) {
      canSeePayroll = true;
    }
  }
  const access = {
    canSeePayroll: canSeePayroll,
    canEdit: !isMyOwnProfile && can(me, PERMISSIONS.EMPLOYEES_EDIT),
  };

  const result = await overviewService.getEmployeeOverview(actor, ids, access);
  return sendResult(response, result, 200);
}

export async function addEmployeeNote(request: Request, response: Response) {
  const me = await getLoggedInEmployee(request);
  const actor = { user: request.user, employee: me };
  const ids = { id: String(request.params.id) };
  const result = await recordsService.addNote(actor, ids, request.body);
  return sendResult(response, result, 201);
}

export async function deleteEmployeeNote(request: Request, response: Response) {
  const me = await getLoggedInEmployee(request);
  const actor = { user: request.user, employee: me };
  const ids = { id: String(request.params.id) };
  const result = await recordsService.deleteNote(actor, ids, String(request.params.noteId));
  return sendResult(response, result, 200);
}

export async function addEmployeeDocument(request: Request, response: Response) {
  const me = await getLoggedInEmployee(request);
  const actor = { user: request.user, employee: me };
  const ids = { id: String(request.params.id) };
  const result = await recordsService.addDocument(actor, ids, request.file);
  return sendResult(response, result, 201);
}

export async function deleteEmployeeDocument(request: Request, response: Response) {
  const me = await getLoggedInEmployee(request);
  const actor = { user: request.user, employee: me };
  const ids = { id: String(request.params.id) };
  const result = await recordsService.deleteDocument(actor, ids, String(request.params.documentId));
  return sendResult(response, result, 200);
}

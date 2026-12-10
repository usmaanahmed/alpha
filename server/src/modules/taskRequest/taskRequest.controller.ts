import type { Request, Response } from "express";
import * as taskRequestService from "./taskRequest.service.js";
import * as taskRequestRepository from "./taskRequest.repository.js";
import { getLoggedInEmployee } from "../../utils/taskAccess.util.js";
import { notifyRequestSent, notifyRequestDecided } from "../../utils/notification.util.js";

// The task requests of the employee who is logged in.
export async function getMyRequests(request: Request, response: Response) {
  const data = await taskRequestService.getMyRequests(
    String(request.user?.organizationId),
    String(request.user?.employeeId)
  );

  return response.status(200).json({ success: true, data: data });
}

// The requests the logged in person may answer.
export async function getRequestsToAnswer(request: Request, response: Response) {
  const actor = {
    user: request.user,
    employee: await getLoggedInEmployee(request),
  };
  const result = await taskRequestService.getRequestsToAnswer(actor);

  if (result.status === "forbidden") {
    return response.status(403).json({ success: false, message: result.message });
  }

  return response.status(200).json({ success: true, data: result.data });
}

export async function createRequest(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await taskRequestService.createRequest(
    organizationId,
    String(request.user?.employeeId),
    request.body
  );

  if (result.status === "invalid") {
    return response.status(400).json({ success: false, message: result.message });
  }

  // Tell the people who answer. A failed notification must never break the
  // request itself.
  try {
    await notifyRequestSent({
      organizationId: organizationId,
      module: "tasks",
      whatText: "a task request",
      employeeName: result.employeeName,
      actorUserId: String(request.user?.userId),
    });
  } catch (error) {
    console.log("Could not write the notification:", error);
  }

  return response.status(201).json({ success: true, message: result.message });
}

// One handler for approve and reject, the route says which one it is.
function makeAnswerHandler(decision: "approved" | "rejected") {
  return async function (request: Request, response: Response) {
    const organizationId = String(request.user?.organizationId);
    const actor = {
      user: request.user,
      employee: await getLoggedInEmployee(request),
    };
    const decidedByName = await taskRequestRepository.findUserName(String(request.user?.userId));
    const note = request.body.decisionNote || "";

    const result = await taskRequestService.answerRequest(
      actor,
      String(request.params.id),
      decision,
      note,
      decidedByName
    );

    let statusCode = 200;

    if (result.status === "invalid") {
      statusCode = 400;
    }

    if (result.status === "forbidden") {
      statusCode = 403;
    }

    if (result.status === "not_found") {
      statusCode = 404;
    }

    if (result.status === "success" && result.employeeId) {
      try {
        await notifyRequestDecided({
          organizationId: organizationId,
          module: "tasks",
          employeeId: result.employeeId,
          whatText: 'task request "' + result.title + '"',
          decision: decision,
          decisionNote: note.trim(),
          byName: decidedByName,
          actorUserId: String(request.user?.userId),
        });
      } catch (error) {
        console.log("Could not write the notification:", error);
      }
    }

    return response.status(statusCode).json({
      success: result.status === "success",
      message: result.message,
    });
  };
}

export const approveRequest = makeAnswerHandler("approved");
export const rejectRequest = makeAnswerHandler("rejected");

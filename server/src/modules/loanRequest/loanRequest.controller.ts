import type { Request, Response } from "express";
import * as loanRequestService from "./loanRequest.service.js";
import * as loanRequestRepository from "./loanRequest.repository.js";
import { notifyRequestSent, notifyRequestDecided } from "../../utils/notification.util.js";

function requestText(loanType: string | undefined) {
  return loanType === "car" ? "car loan request" : "loan request";
}

// The loans of the employee who is logged in.
export async function getMyRequests(request: Request, response: Response) {
  const data = await loanRequestService.getMyRequests(
    String(request.user?.organizationId),
    String(request.user?.employeeId)
  );

  return response.status(200).json({ success: true, data: data });
}

// Every request of the organization (for the people who answer them).
export async function getAllRequests(request: Request, response: Response) {
  const data = await loanRequestService.getAllRequests(String(request.user?.organizationId));

  return response.status(200).json({ success: true, data: data });
}

export async function createRequest(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await loanRequestService.createRequest(
    organizationId,
    String(request.user?.employeeId),
    request.body
  );

  if (result.status === "invalid") {
    return response.status(400).json({ success: false, message: result.message });
  }

  // Tell the people who answer loan requests. A failed notification must
  // never break the request itself.
  try {
    await notifyRequestSent({
      organizationId: organizationId,
      module: "loans",
      whatText: "a " + requestText(result.loanType),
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
    const decidedByName = await loanRequestRepository.findUserName(String(request.user?.userId));
    const note = request.body.decisionNote || "";

    const result = await loanRequestService.answerRequest(
      organizationId,
      String(request.params.id),
      decision,
      note,
      decidedByName,
      request.body.downPaymentPercent
    );

    let statusCode = 200;

    if (result.status === "invalid") {
      statusCode = 400;
    }

    if (result.status === "not_found") {
      statusCode = 404;
    }

    if (result.status === "success" && result.employeeId) {
      try {
        await notifyRequestDecided({
          organizationId: organizationId,
          module: "loans",
          employeeId: result.employeeId,
          whatText: requestText(result.loanType),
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

// The organization marks the down payment of an approved car loan as paid.
export async function markDownPaymentPaid(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const paidByName = await loanRequestRepository.findUserName(String(request.user?.userId));

  const result = await loanRequestService.markDownPaymentPaid(
    organizationId,
    String(request.params.id),
    paidByName
  );

  let statusCode = 200;

  if (result.status === "invalid") {
    statusCode = 400;
  }

  if (result.status === "not_found") {
    statusCode = 404;
  }

  return response.status(statusCode).json({
    success: result.status === "success",
    message: result.message,
  });
}

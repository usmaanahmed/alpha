import type { Request, Response } from "express";
import * as medicalService from "./medical.service.js";
import * as medicalRepository from "./medical.repository.js";
import { getUploadedFiles, deleteUploadedFiles } from "../../middlewares/upload.middleware.js";
import { notifyRequestSent, notifyRequestDecided } from "../../utils/notification.util.js";

export async function getMedicalEmployees(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const data = await medicalService.getMedicalEmployees(organizationId);

  return response.status(200).json({
    success: true,
    data: data,
  });
}

// The admin applies for an employee (approved at once).
export async function createClaim(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await medicalService.createClaim(
    organizationId,
    request.body,
    getUploadedFiles(request),
    "admin"
  );

  let statusCode = 201;

  if (result.status === "invalid") {
    statusCode = 400;
    // multer already saved the files, but the claim was refused,
    // so nobody will ever use them.
    deleteUploadedFiles(request);
  }

  return response.status(statusCode).json({
    success: result.status === "success",
    message: result.message,
    data: result.data,
  });
}

// An employee applies for themselves. The claim waits as "pending".
export async function createMyClaim(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);

  // The employee is always the one who is logged in, whatever the form says.
  const input = { ...request.body, employeeId: String(request.user?.employeeId) };

  const result = await medicalService.createClaim(
    organizationId,
    input,
    getUploadedFiles(request),
    "employee"
  );

  if (result.status === "invalid") {
    deleteUploadedFiles(request);
    return response.status(400).json({ success: false, message: result.message });
  }

  // Tell the people who answer medical requests.
  try {
    await notifyRequestSent({
      organizationId: organizationId,
      module: "medical",
      whatText: "a medical request",
      employeeName: result.employeeName || "An employee",
      actorUserId: String(request.user?.userId),
    });
  } catch (error) {
    console.log("Could not write the notification:", error);
  }

  return response.status(201).json({ success: true, message: result.message });
}

export async function getClaims(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const claims = await medicalService.getClaims(organizationId);

  return response.status(200).json({
    success: true,
    data: claims,
  });
}

// The limit and the claims of the employee who is logged in.
export async function getMyMedical(request: Request, response: Response) {
  const data = await medicalService.getMyMedical(
    String(request.user?.organizationId),
    String(request.user?.employeeId)
  );

  return response.status(200).json({ success: true, data: data });
}

// The limit and the claims of one employee, for the admin who opens the
// employee profile (the employee id is the :id).
export async function getEmployeeMedical(request: Request, response: Response) {
  const data = await medicalService.getMyMedical(
    String(request.user?.organizationId),
    String(request.params.id)
  );

  return response.status(200).json({ success: true, data: data });
}

// One handler for approve and reject, the route says which one it is.
function makeAnswerHandler(decision: "approved" | "rejected") {
  return async function (request: Request, response: Response) {
    const organizationId = String(request.user?.organizationId);
    const decidedByName = await medicalRepository.findUserName(String(request.user?.userId));
    const note = request.body.decisionNote || "";

    const result = await medicalService.answerClaim(
      organizationId,
      String(request.params.id),
      decision,
      note,
      decidedByName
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
          module: "medical",
          employeeId: result.employeeId,
          whatText: "medical request",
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

export const approveClaim = makeAnswerHandler("approved");
export const rejectClaim = makeAnswerHandler("rejected");

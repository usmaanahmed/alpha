import type { Request, Response } from "express";
import * as medicalService from "./medical.service.js";

export async function getMedicalEmployees(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const data = await medicalService.getMedicalEmployees(organizationId);

  return response.status(200).json({
    success: true,
    data: data,
  });
}

export async function createClaim(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await medicalService.createClaim(organizationId, request.body);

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

export async function getClaims(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const claims = await medicalService.getClaims(organizationId);

  return response.status(200).json({
    success: true,
    data: claims,
  });
}

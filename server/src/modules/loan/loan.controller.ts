import type { Request, Response } from "express";
import * as loanService from "./loan.service.js";

export async function getLoanEmployees(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const data = await loanService.getLoanEmployees(organizationId);

  return response.status(200).json({
    success: true,
    data: data,
  });
}

export async function createLoan(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await loanService.createLoan(organizationId, request.body);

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

export async function getPendingLoans(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const loans = await loanService.getPendingLoans(organizationId);

  return response.status(200).json({
    success: true,
    data: loans,
  });
}

export async function collectInstallment(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await loanService.collectInstallment(
    organizationId,
    String(request.params.id),
    request.body
  );

  let statusCode = 201;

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

export async function getAllLoans(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const groups = await loanService.getAllLoans(organizationId);

  return response.status(200).json({
    success: true,
    data: groups,
  });
}

// The loans of the employee who is logged in (data is null when there is none).
export async function getMyLoans(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const employeeId = String(request.user?.employeeId);
  const group = await loanService.getEmployeeLoans(organizationId, employeeId);

  return response.status(200).json({
    success: true,
    data: group,
  });
}

// The loans of one employee (data is null when the employee has no loan).
export async function getEmployeeLoans(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const group = await loanService.getEmployeeLoans(organizationId, String(request.params.id));

  return response.status(200).json({
    success: true,
    data: group,
  });
}

// Controllers read request values and send HTTP responses.
import type { Request, Response } from "express";
import * as payrollService from "./payroll.service.js";
import type { ServiceResult } from "./payroll.types.js";
import { notifyPayslipPaid } from "../../utils/notification.util.js";

// Turn the answer of the service into the right HTTP status.
function sendResult(response: Response, result: ServiceResult) {
  if (result.status === "not_found") {
    return response.status(404).json({ success: false, message: result.message });
  }

  if (result.status === "invalid") {
    return response.status(400).json({ success: false, message: result.message });
  }

  return response.status(200).json({
    success: true,
    message: result.message,
    data: result.data,
  });
}

// GET /api/payroll/settings
export async function getSettings(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.getSettings(organizationId);

  return response.status(200).json({ success: true, data: result });
}

// PUT /api/payroll/settings
export async function updateSettings(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.updateSettings(organizationId, request.body);

  return sendResult(response, result);
}

// GET /api/payroll?year=2026&month=11
// Without a year or a month we use the current one.
export async function getPayslips(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const now = new Date();

  let year = Number(request.query.year);
  let month = Number(request.query.month);

  if (!year) {
    year = now.getFullYear();
  }

  if (!month || month < 1 || month > 12) {
    month = now.getMonth() + 1;
  }

  const payslips = await payrollService.getPayslips(organizationId, year, month);

  return response.status(200).json({ success: true, data: payslips });
}

// GET /api/payroll/:id
export async function getPayslip(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.getPayslip(organizationId, String(request.params.id));

  return sendResult(response, result);
}

// POST /api/payroll/generate
export async function generatePayroll(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.generatePayroll(organizationId, request.body);

  return sendResult(response, result);
}

// PUT /api/payroll/:id
export async function updatePayslip(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.updatePayslip(
    organizationId,
    String(request.params.id),
    request.body
  );

  return sendResult(response, result);
}

// PATCH /api/payroll/:id/paid
export async function markPaid(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.markPaid(organizationId, String(request.params.id));

  // The employee is waiting for their salary, so they hear when it is paid.
  if (result.status === "success" && result.data) {
    const payslip = result.data as {
      employee: { _id?: unknown };
      year: number;
      month: number;
      netSalary: number;
    };

    try {
      await notifyPayslipPaid({
        organizationId: organizationId,
        employeeId: String(payslip.employee._id || payslip.employee),
        year: payslip.year,
        month: payslip.month,
        netSalary: payslip.netSalary,
        actorUserId: String(request.user?.userId),
      });
    } catch (error) {
      console.log("Could not write the notification:", error);
    }
  }

  return sendResult(response, result);
}

// DELETE /api/payroll/:id
export async function deletePayslip(request: Request, response: Response) {
  const organizationId = String(request.user?.organizationId);
  const result = await payrollService.deletePayslip(organizationId, String(request.params.id));

  return sendResult(response, result);
}

import express from "express";
import {
  getSettings,
  updateSettings,
  getPayslips,
  getPayslip,
  generatePayroll,
  updatePayslip,
  markPaid,
  deletePayslip,
} from "./payroll.controller.js";
import {
  payrollSettingsSchema,
  generatePayrollSchema,
  payslipUpdateSchema,
} from "./payroll.validator.js";
import {
  validateBody,
  validateIdParam,
} from "../../middlewares/validate.middleware.js";
import {
  requireLogin,
  requireOrganizationOrEmployee,
} from "../../middlewares/auth.middleware.js";
import {
  requirePermission,
  requireModule,
} from "../../middlewares/permission.middleware.js";
import { MODULES } from "../../config/modules.js";
import { PERMISSIONS } from "../../config/permissions.js";

const router = express.Router();

// The payroll belongs to one organization. What each person may do comes
// from the permissions of their role: the organization account has them all.
router.use(requireLogin);
router.use(requireOrganizationOrEmployee);
router.use(requireModule(MODULES.PAYROLL));

// The two settings routes must come before "/:id", otherwise express would
// read the word "settings" as an id.
router.get(
  "/settings",
  requirePermission(PERMISSIONS.PAYROLL_VIEW),
  getSettings
);

router.put(
  "/settings",
  requirePermission(PERMISSIONS.PAYROLL_SETTINGS),
  validateBody(payrollSettingsSchema),
  updateSettings
);

// The payslips of one month.
router.get(
  "/",
  requirePermission(PERMISSIONS.PAYROLL_VIEW),
  getPayslips
);

// Make (or make again) the payslips of one month.
router.post(
  "/generate",
  requirePermission(PERMISSIONS.PAYROLL_GENERATE),
  validateBody(generatePayrollSchema),
  generatePayroll
);

router.get(
  "/:id",
  requirePermission(PERMISSIONS.PAYROLL_VIEW),
  validateIdParam,
  getPayslip
);

router.put(
  "/:id",
  requirePermission(PERMISSIONS.PAYROLL_EDIT),
  validateIdParam,
  validateBody(payslipUpdateSchema),
  updatePayslip
);

router.patch(
  "/:id/paid",
  requirePermission(PERMISSIONS.PAYROLL_EDIT),
  validateIdParam,
  markPaid
);

router.delete(
  "/:id",
  requirePermission(PERMISSIONS.PAYROLL_DELETE),
  validateIdParam,
  deletePayslip
);

export default router;

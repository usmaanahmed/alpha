import express from "express";
import {
  getMyRequests,
  getAllRequests,
  createRequest,
  approveRequest,
  rejectRequest,
  markDownPaymentPaid,
} from "./loanRequest.controller.js";
import { loanRequestSchema, decisionSchema } from "./loanRequest.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import {
  requireLogin,
  requireEmployee,
  requireOrganizationOrEmployee,
} from "../../middlewares/auth.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";
import { PERMISSIONS } from "../../config/permissions.js";

const router = express.Router();

router.use(requireLogin);

// An employee: ask for a loan and read my own requests.
router.get("/mine", requireEmployee, getMyRequests);
router.post("/", requireEmployee, validateBody(loanRequestSchema), createRequest);

// The people who answer: the organization account, and the employees whose
// role has "loans.approve".
router.get(
  "/",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.LOANS_APPROVE),
  getAllRequests
);
router.patch(
  "/:id/approve",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.LOANS_APPROVE),
  validateIdParam,
  validateBody(decisionSchema),
  approveRequest
);
router.patch(
  "/:id/reject",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.LOANS_APPROVE),
  validateIdParam,
  validateBody(decisionSchema),
  rejectRequest
);

// The organization paid the down payment of the car.
router.patch(
  "/:id/down-payment-paid",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.LOANS_APPROVE),
  validateIdParam,
  markDownPaymentPaid
);

export default router;

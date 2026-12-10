import express from "express";
import {
  getMedicalEmployees,
  createClaim,
  createMyClaim,
  getClaims,
  getMyMedical,
  getEmployeeMedical,
  approveClaim,
  rejectClaim,
} from "./medical.controller.js";
import { medicalSchema, myMedicalSchema, decisionSchema } from "./medical.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import { uploadMedicalDocuments } from "../../middlewares/upload.middleware.js";
import {
  requireLogin,
  requireOrganization,
  requireEmployee,
  requireOrganizationOrEmployee,
} from "../../middlewares/auth.middleware.js";
import { requirePermission } from "../../middlewares/permission.middleware.js";
import { PERMISSIONS } from "../../config/permissions.js";

const router = express.Router();

router.use(requireLogin);

// ---- The employee: apply for myself and read my own claims ----
router.get("/mine", requireEmployee, getMyMedical);

// The form is a multipart form because it can carry documents:
// uploadMedicalDocuments reads the files first, then validateBody checks the rest.
router.post("/mine", requireEmployee, uploadMedicalDocuments, validateBody(myMedicalSchema), createMyClaim);

// ---- The people who answer: the organization account, and the employees
// whose role has "medical.approve" ----
router.patch(
  "/:id/approve",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.MEDICAL_APPROVE),
  validateIdParam,
  validateBody(decisionSchema),
  approveClaim
);
router.patch(
  "/:id/reject",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.MEDICAL_APPROVE),
  validateIdParam,
  validateBody(decisionSchema),
  rejectClaim
);
router.get(
  "/requests",
  requireOrganizationOrEmployee,
  requirePermission(PERMISSIONS.MEDICAL_APPROVE),
  getClaims
);

// ---- The admin pages. Like the loans, only the organization account ----
router.get("/employees", requireOrganization, getMedicalEmployees);

router.get("/claims", requireOrganization, getClaims);

// The medical limit and claims of one employee (for the employee profile).
router.get("/employee/:id", requireOrganization, validateIdParam, getEmployeeMedical);

router.post(
  "/",
  requireOrganization,
  uploadMedicalDocuments,
  validateBody(medicalSchema),
  createClaim
);

export default router;

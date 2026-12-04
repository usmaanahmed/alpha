import express from "express";
import { getMedicalEmployees, createClaim, getClaims } from "./medical.controller.js";
import { medicalSchema } from "./medical.validator.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { requireLogin, requireOrganization } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Like the loans, only the organization account (the admin) uses the medical
// pages for now.
router.use(requireLogin, requireOrganization);

router.get("/employees", getMedicalEmployees);

router.get("/claims", getClaims);

router.post("/", validateBody(medicalSchema), createClaim);

export default router;

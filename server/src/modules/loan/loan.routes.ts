import express from "express";
import {
  getLoanEmployees,
  createLoan,
  getPendingLoans,
  getAllLoans,
  getEmployeeLoans,
  collectInstallment,
} from "./loan.controller.js";
import { loanSchema, collectSchema } from "./loan.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import { requireLogin, requireOrganization } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// For now only the organization account (the admin) uses the loan pages, so
// there is no loan permission yet. One can be added when employees get access.
router.use(requireLogin, requireOrganization);

router.get("/employees", getLoanEmployees);

router.get("/pending", getPendingLoans);

// Every loan, grouped by employee.
router.get("/all", getAllLoans);

// The loans of one employee (the employee id is the :id).
router.get("/employee/:id", validateIdParam, getEmployeeLoans);

router.post("/", validateBody(loanSchema), createLoan);

// Collect the installment of one month of one loan.
router.post("/:id/collect", validateIdParam, validateBody(collectSchema), collectInstallment);

export default router;

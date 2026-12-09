import express from "express";
import {
  getLoanEmployees,
  createLoan,
  getPendingLoans,
  getAllLoans,
  getEmployeeLoans,
  getMyLoans,
  collectInstallment,
} from "./loan.controller.js";
import { loanSchema, collectSchema } from "./loan.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import {
  requireLogin,
  requireOrganization,
  requireEmployee,
} from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.use(requireLogin);

// An employee reads only their own loans (for the employee dashboard). This
// route is above requireOrganization on purpose, because an employee is not
// the organization account.
router.get("/mine", requireEmployee, getMyLoans);

// Every route below is only for the organization account (the admin).
router.use(requireOrganization);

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

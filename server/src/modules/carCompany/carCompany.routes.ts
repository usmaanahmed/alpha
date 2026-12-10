import express from "express";
import { getCompanies, addCompany } from "./carCompany.controller.js";
import { carCompanySchema } from "./carCompany.validator.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { requireLogin, requireEmployee } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// The list belongs to the car loan form, which only an employee (a manager)
// fills. The server checks the manager rule again when the request is sent.
router.use(requireLogin, requireEmployee);

router.get("/", getCompanies);
router.post("/", validateBody(carCompanySchema), addCompany);

export default router;

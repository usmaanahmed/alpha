import express from "express";
import {
  getMyRequests,
  getRequestsToAnswer,
  createRequest,
  approveRequest,
  rejectRequest,
} from "./taskRequest.controller.js";
import { taskRequestSchema, taskRequestDecisionSchema } from "./taskRequest.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import {
  requireLogin,
  requireEmployee,
  requireOrganizationOrEmployee,
} from "../../middlewares/auth.middleware.js";
import { requireModule } from "../../middlewares/permission.middleware.js";
import { MODULES } from "../../config/modules.js";

const router = express.Router();

router.use(requireLogin);

// A task request belongs to the tasks module the SaaS owner sold.
router.use(requireModule(MODULES.TASKS));

// An employee: ask for a task and read my own requests.
router.get("/mine", requireEmployee, getMyRequests);
router.post("/", requireEmployee, validateBody(taskRequestSchema), createRequest);

// The people who answer. Who may do it (organization, "tasks.assign" or a
// team lead) is checked in the service, because a team lead has no
// permission to look at in a middleware.
router.get("/", requireOrganizationOrEmployee, getRequestsToAnswer);
router.patch(
  "/:id/approve",
  requireOrganizationOrEmployee,
  validateIdParam,
  validateBody(taskRequestDecisionSchema),
  approveRequest
);
router.patch(
  "/:id/reject",
  requireOrganizationOrEmployee,
  validateIdParam,
  validateBody(taskRequestDecisionSchema),
  rejectRequest
);

export default router;

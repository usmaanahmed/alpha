import express from "express";
import {
  getAllTaskTypes,
  createTaskType,
  deleteTaskType,
} from "./taskType.controller.js";
import { taskTypeSchema } from "./taskType.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import { requireLogin, requireOrganizationOrEmployee } from "../../middlewares/auth.middleware.js";
import { requirePermission, requireModule } from "../../middlewares/permission.middleware.js";
import { MODULES } from "../../config/modules.js";
import { PERMISSIONS } from "../../config/permissions.js";

const router = express.Router();

router.use(requireLogin, requireOrganizationOrEmployee);

// Task types belong to the tasks module.
router.use(requireModule(MODULES.TASKS));

// Everybody who sees tasks reads the list, to show the type's icon.
router.get("/", getAllTaskTypes);

// The organization, and the roles that may assign tasks, add and remove types.
router.post("/", requirePermission(PERMISSIONS.TASKS_ASSIGN), validateBody(taskTypeSchema), createTaskType);

router.delete("/:id", requirePermission(PERMISSIONS.TASKS_ASSIGN), validateIdParam, deleteTaskType);

export default router;

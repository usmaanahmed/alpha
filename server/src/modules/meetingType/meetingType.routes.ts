import express from "express";
import {
  getAllMeetingTypes,
  createMeetingType,
  deleteMeetingType,
} from "./meetingType.controller.js";
import { meetingTypeSchema } from "./meetingType.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import { requireLogin, requireOrganizationOrEmployee } from "../../middlewares/auth.middleware.js";
import { requirePermission, requireModule } from "../../middlewares/permission.middleware.js";
import { MODULES } from "../../config/modules.js";
import { PERMISSIONS } from "../../config/permissions.js";

const router = express.Router();

router.use(requireLogin, requireOrganizationOrEmployee);

// Meeting types belong to the meetings module.
router.use(requireModule(MODULES.MEETINGS));

// Everybody who can see meetings reads the list, to show the type's icon.
router.get("/", getAllMeetingTypes);

// Whoever may schedule a meeting may also add and remove meeting types.
router.post("/", requirePermission(PERMISSIONS.MEETINGS_CREATE), validateBody(meetingTypeSchema), createMeetingType);

router.delete("/:id", requirePermission(PERMISSIONS.MEETINGS_CREATE), validateIdParam, deleteMeetingType);

export default router;

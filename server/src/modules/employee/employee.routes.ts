import express from "express";
import type { Request, Response, NextFunction } from "express";
import {
  updateMyProfile,
  createEmployee,
  getAllEmployees,
  getOneEmployee,
  getEmployeeAttendance,
  getEmployeeLeaves,
  getEmployeeLeaveBalance,
  updateEmployee,
  changeEmployeePassword,
  deleteEmployee,
} from "./employee.controller.js";
import {
  downloadTemplate,
  exportEmployees,
  importEmployees,
} from "./employeeExcel.controller.js";
import { bulkDeleteEmployees, bulkChangeStatus } from "./employeeBulk.controller.js";
import { getEmployeeActivity } from "./employeeActivity.controller.js";
import {
  getEmployeeOverview,
  addEmployeeNote,
  deleteEmployeeNote,
  addEmployeeDocument,
  deleteEmployeeDocument,
} from "./employeeRecords.controller.js";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateMyProfileSchema,
  changeEmployeePasswordSchema,
  bulkDeleteEmployeesSchema,
  bulkStatusEmployeesSchema,
  createNoteSchema,
} from "./employee.validator.js";
import { validateBody, validateIdParam } from "../../middlewares/validate.middleware.js";
import { requireLogin, requireEmployee, requireOrganizationOrEmployee } from "../../middlewares/auth.middleware.js";
import { requirePermission, requireModule, requireFeature } from "../../middlewares/permission.middleware.js";
import { MODULES, FEATURES } from "../../config/modules.js";
import { PERMISSIONS } from "../../config/permissions.js";
import { uploadEmployeePhoto, uploadEmployeeSheet, uploadEmployeeDocument } from "../../middlewares/upload.middleware.js";

const router = express.Router();

// The organization account and its employees both come here, and the
// permission written on every line decides who really passes.
router.use(requireLogin, requireOrganizationOrEmployee);

// The SaaS owner sold this module to this organization, or it did not.
// One line here closes EVERY route below it for a workspace that does not
// have the module, the pages that need no permission at all included.
router.use(requireModule(MODULES.EMPLOYEES));

// "My Profile": the same answers as the detail page, but always for the
// logged in employee, so no permission is needed. useMyEmployeeId writes my
// own id into the url id, and the normal controllers do the rest. These
// routes must stay above the "/:id" ones, otherwise "me" would be read as an id.
function useMyEmployeeId(request: Request, response: Response, next: NextFunction) {
  request.params.id = String(request.user?.employeeId);
  next();
}

router.get("/me", requireEmployee, useMyEmployeeId, getOneEmployee);

router.get("/me/attendance", requireEmployee, useMyEmployeeId, getEmployeeAttendance);

router.get("/me/leave-balance", requireEmployee, useMyEmployeeId, getEmployeeLeaveBalance);

router.get("/me/overview", requireEmployee, useMyEmployeeId, getEmployeeOverview);

// Only the personal fields can be changed here (see updateMyProfileSchema).
router.put("/me", requireEmployee, uploadEmployeePhoto, validateBody(updateMyProfileSchema), updateMyProfile);

router.get("/", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), getAllEmployees);

// The Excel files. These three must stay above the "/:id" routes, otherwise
// Express would read the word "template" as the id of an employee.
router.get("/template", requirePermission(PERMISSIONS.EMPLOYEES_CREATE), downloadTemplate);

router.get("/export", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), exportEmployees);

router.post("/import", requirePermission(PERMISSIONS.EMPLOYEES_CREATE), uploadEmployeeSheet, importEmployees);

// The actions of the selected rows of the table. They sit above the "/:id"
// routes for the same reason as the Excel ones.
router.post("/bulk-delete", requirePermission(PERMISSIONS.EMPLOYEES_DELETE), validateBody(bulkDeleteEmployeesSchema), bulkDeleteEmployees);

router.patch("/bulk-status", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateBody(bulkStatusEmployeesSchema), bulkChangeStatus);

// The read routes of one employee, used by the employee detail page.
router.get("/:id", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), validateIdParam, getOneEmployee);

router.get("/:id/attendance", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), validateIdParam, getEmployeeAttendance);

router.get("/:id/leaves", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), validateIdParam, getEmployeeLeaves);

router.get("/:id/leave-balance", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), validateIdParam, getEmployeeLeaveBalance);

// The numbers and records behind the panels of the detail page: performance,
// hours, payroll, documents and notes. The payroll part inside is only filled
// for somebody who also carries "salaries.view". (On "/me/overview" the
// employee always gets their own payroll.)
router.get("/:id/overview", requirePermission(PERMISSIONS.EMPLOYEES_VIEW), validateIdParam, getEmployeeOverview);

// The internal notes and the documents of one employee.
router.post("/:id/notes", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateIdParam, validateBody(createNoteSchema), addEmployeeNote);

router.delete("/:id/notes/:noteId", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateIdParam, deleteEmployeeNote);

// The permission is asked before the file is read, so a request that is not
// allowed never leaves a file behind on the disk.
router.post("/:id/documents", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateIdParam, uploadEmployeeDocument, addEmployeeDocument);

router.delete("/:id/documents/:documentId", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateIdParam, deleteEmployeeDocument);

// What this person is busy with today: their tasks, their meetings, whether
// they are in, and what they last did. It is read by the accordion of the
// employee table, one row at a time.
//
// It reads from four modules but it is still the employees module asking
// "what is my person doing", so it needs the same permission as the rest of
// this file. The dashboard routes are built the same way: one permission for
// an answer that touches several modules.
router.get("/:id/activity", requireFeature(FEATURES.EMPLOYEES_ACTIVITY), requirePermission(PERMISSIONS.EMPLOYEES_VIEW), validateIdParam, getEmployeeActivity);

// The two forms below carry the employee picture, so they are sent as
// multipart instead of JSON. uploadEmployeePhoto must run first: it reads
// the file and puts all the normal text fields into req.body, and only
// after that validateBody has something to check.
//
// The permission is asked before the file is read, so a request that is not
// allowed never leaves a picture behind on the disk.
router.post("/", requirePermission(PERMISSIONS.EMPLOYEES_CREATE), uploadEmployeePhoto, validateBody(createEmployeeSchema), createEmployee);

router.put("/:id", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateIdParam, uploadEmployeePhoto, validateBody(updateEmployeeSchema), updateEmployee);

// Giving somebody a new login password is part of editing that person.
router.patch("/:id/password", requirePermission(PERMISSIONS.EMPLOYEES_EDIT), validateIdParam, validateBody(changeEmployeePasswordSchema), changeEmployeePassword);

router.delete("/:id", requirePermission(PERMISSIONS.EMPLOYEES_DELETE), validateIdParam, deleteEmployee);

export default router;

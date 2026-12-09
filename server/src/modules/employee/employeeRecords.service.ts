import type { EmployeeIds, NoteInput } from "./employee.types.js";
import mongoose from "mongoose";
import * as repository from "./employeeRecords.repository.js";
import type { ServiceActor, UploadedFile } from "../../types/service.types.js";
import { deleteFileUploads, deleteEmployeeDocumentFile } from "../../middlewares/upload.middleware.js";

// The notes and documents on the employee detail page.

export async function addNote(actor: ServiceActor, ids: EmployeeIds, input: NoteInput) {
  const organizationId = String(actor.user?.organizationId);
  const exists = await repository.employeeExists(ids.id, organizationId);
  if (!exists) {
    return { status: "not_found", message: "Employee not found" };
  }

  // The organization account is not an employee, so it signs as "Organization".
  let writerName = "Organization";
  if (actor.employee) {
    writerName = actor.employee.employee.name;
  }

  await repository.pushNote(ids.id, organizationId, {
    title: input.title,
    body: input.body || "",
    createdByName: writerName,
  });
  return { status: "success", message: "Note added" };
}

export async function deleteNote(actor: ServiceActor, ids: EmployeeIds, noteId: string) {
  if (!mongoose.isValidObjectId(noteId)) {
    return { status: "invalid", message: "Invalid note id" };
  }
  const organizationId = String(actor.user?.organizationId);
  const exists = await repository.employeeExists(ids.id, organizationId);
  if (!exists) {
    return { status: "not_found", message: "Employee not found" };
  }
  await repository.pullNote(ids.id, organizationId, noteId);
  return { status: "success", message: "Note deleted" };
}

export async function addDocument(actor: ServiceActor, ids: EmployeeIds, file: UploadedFile | undefined) {
  if (!file) {
    return { status: "invalid", message: "Please choose a file" };
  }

  const organizationId = String(actor.user?.organizationId);
  const exists = await repository.employeeExists(ids.id, organizationId);
  if (!exists) {
    // multer already saved the file, so we throw it away.
    deleteFileUploads([file]);
    return { status: "not_found", message: "Employee not found" };
  }

  // The organization account has no employee id, so uploadedBy stays null.
  let uploadedBy = null;
  let uploadedByType: "organization" | "employee" = "organization";
  if (actor.employee) {
    uploadedBy = actor.employee.employee._id;
    uploadedByType = "employee";
  }

  await repository.pushDocument(ids.id, organizationId, {
    fileName: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    uploadedBy: uploadedBy,
    uploadedByType: uploadedByType,
    uploadedAt: new Date(),
  });
  return { status: "success", message: "Document uploaded" };
}

export async function deleteDocument(actor: ServiceActor, ids: EmployeeIds, documentId: string) {
  if (!mongoose.isValidObjectId(documentId)) {
    return { status: "invalid", message: "Invalid document id" };
  }
  const organizationId = String(actor.user?.organizationId);
  const employee = await repository.findDocuments(ids.id, organizationId);
  if (!employee) {
    return { status: "not_found", message: "Employee not found" };
  }

  const document = employee.documents.find((item) => String(item._id) === documentId);
  if (!document) {
    return { status: "not_found", message: "Document not found" };
  }

  await repository.pullDocument(ids.id, organizationId, documentId);
  deleteEmployeeDocumentFile(document.fileName);
  return { status: "success", message: "Document deleted" };
}

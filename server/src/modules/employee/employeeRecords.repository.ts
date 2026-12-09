import mongoose from "mongoose";
import { Employee } from "./employee.model.js";
import type { AttachmentData } from "../../types/attachment.schema.js";

// Adds and removes use updateOne with $push / $pull, so the employee does not
// have to be loaded (the documents and notes are hidden by default).

export async function employeeExists(employeeId: string, organizationId: string) {
  return Employee.exists({ _id: employeeId, organization: organizationId });
}

export async function pushNote(
  employeeId: string,
  organizationId: string,
  note: { title: string; body: string; createdByName: string },
) {
  return Employee.updateOne(
    { _id: employeeId, organization: organizationId },
    { $push: { notes: note } },
  );
}

export async function pullNote(employeeId: string, organizationId: string, noteId: string) {
  return Employee.updateOne(
    { _id: employeeId, organization: organizationId },
    { $pull: { notes: { _id: new mongoose.Types.ObjectId(noteId) } } },
  );
}

export async function pushDocument(
  employeeId: string,
  organizationId: string,
  document: Omit<AttachmentData, "_id">,
) {
  return Employee.updateOne(
    { _id: employeeId, organization: organizationId },
    { $push: { documents: document } },
  );
}

// Reads the documents of one employee, to find the file name before deleting.
export async function findDocuments(employeeId: string, organizationId: string) {
  return Employee.findOne({
    _id: employeeId,
    organization: organizationId,
  }).select("+documents");
}

export async function pullDocument(employeeId: string, organizationId: string, documentId: string) {
  return Employee.updateOne(
    { _id: employeeId, organization: organizationId },
    { $pull: { documents: { _id: new mongoose.Types.ObjectId(documentId) } } },
  );
}

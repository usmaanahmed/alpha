import { Employee } from "../employee/employee.model.js";
import { User } from "../user/user.model.js";
import { TaskRequest } from "./taskRequest.model.js";

type EmployeeWithRole = {
  _id: unknown;
  name: string;
  designation: string;
  photo: string;
  role: { name: string } | null;
};

// An active employee of this organization.
export async function findActiveEmployee(organizationId: string, employeeId: string) {
  return Employee.findOne({ _id: employeeId, organization: organizationId, status: "active" })
    .select("name")
    .lean();
}

export async function insertRequest(data: Record<string, unknown>) {
  return TaskRequest.create(data);
}

export async function findRequestById(organizationId: string, requestId: string) {
  return TaskRequest.findOne({ _id: requestId, organization: organizationId }).lean();
}

// The requests of one employee, newest first.
export async function findRequestsOfEmployee(organizationId: string, employeeId: string) {
  return TaskRequest.find({ organization: organizationId, employee: employeeId })
    .sort({ createdAt: -1 })
    .lean();
}

// Every request of the organization, newest first.
export async function findAllRequests(organizationId: string) {
  return TaskRequest.find({ organization: organizationId })
    .populate<{ employee: EmployeeWithRole | null }>({
      path: "employee",
      select: "name designation photo role",
      populate: { path: "role", select: "name" },
    })
    .sort({ createdAt: -1 })
    .lean();
}

// Answer a request, but only while it is still pending. The "status: pending"
// inside the search stops two people from answering the same request at the
// same moment: the second one finds nothing and gets null.
export async function answerPendingRequest(
  organizationId: string,
  requestId: string,
  status: "approved" | "rejected",
  decisionNote: string,
  decidedByName: string
) {
  return TaskRequest.findOneAndUpdate(
    { _id: requestId, organization: organizationId, status: "pending" },
    {
      status: status,
      decisionNote: decisionNote,
      decidedAt: new Date(),
      decidedByName: decidedByName,
    },
    { new: true }
  );
}

// Put a request back to pending, used when the task could not be created.
export async function reopenRequest(requestId: string) {
  return TaskRequest.findByIdAndUpdate(requestId, {
    status: "pending",
    decisionNote: "",
    decidedAt: null,
    decidedByName: "",
  });
}

export async function saveTaskOfRequest(requestId: string, taskId: string) {
  return TaskRequest.findByIdAndUpdate(requestId, { task: taskId });
}

// The name of the account that answers (a person or the organization).
export async function findUserName(userId: string) {
  const user = await User.findById(userId).select("name").lean();
  return user ? user.name : "";
}

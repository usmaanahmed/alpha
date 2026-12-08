import { Employee } from "../employee/employee.model.js";
import { User } from "../user/user.model.js";
import { LoanRequest } from "./loanRequest.model.js";

type EmployeeWithRole = {
  _id: unknown;
  name: string;
  designation: string;
  photo: string;
  role: { name: string } | null;
};

// An active employee of this organization, with the name of the role.
export async function findActiveEmployee(organizationId: string, employeeId: string) {
  return Employee.findOne({ _id: employeeId, organization: organizationId, status: "active" })
    .populate<{ role: { name: string } | null }>("role", "name")
    .lean();
}

export async function insertRequest(data: Record<string, unknown>) {
  return LoanRequest.create(data);
}

export async function findRequestById(organizationId: string, requestId: string) {
  return LoanRequest.findOne({ _id: requestId, organization: organizationId })
    .populate<{ employee: EmployeeWithRole | null }>({
      path: "employee",
      select: "name designation photo role",
      populate: { path: "role", select: "name" },
    })
    .lean();
}

// The requests of one employee, newest first.
export async function findRequestsOfEmployee(organizationId: string, employeeId: string) {
  return LoanRequest.find({ organization: organizationId, employee: employeeId })
    .sort({ createdAt: -1 })
    .lean();
}

// Every request of the organization, newest first.
export async function findAllRequests(organizationId: string) {
  return LoanRequest.find({ organization: organizationId })
    .populate<{ employee: EmployeeWithRole | null }>({
      path: "employee",
      select: "name designation photo role",
      populate: { path: "role", select: "name" },
    })
    .sort({ createdAt: -1 })
    .lean();
}

// Answer a request, but only while it is still pending. The "status: pending"
// inside the search is what stops two people from answering the same request
// at the same moment: the second one finds nothing and gets null.
export async function answerPendingRequest(
  organizationId: string,
  requestId: string,
  status: "approved" | "rejected",
  decisionNote: string,
  decidedByName: string
) {
  return LoanRequest.findOneAndUpdate(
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

// Put a request back to pending, used when the loan could not be created.
export async function reopenRequest(requestId: string) {
  return LoanRequest.findByIdAndUpdate(requestId, {
    status: "pending",
    decisionNote: "",
    decidedAt: null,
    decidedByName: "",
  });
}

export async function saveLoanOfRequest(requestId: string, loanId: string) {
  return LoanRequest.findByIdAndUpdate(requestId, { loan: loanId });
}

// The name of the account that answers (a person or the organization).
export async function findUserName(userId: string) {
  const user = await User.findById(userId).select("name").lean();
  return user ? user.name : "";
}

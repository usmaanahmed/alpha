import type mongoose from "mongoose";
import type { EmployeeIds } from "./employee.types.js";
import { Employee } from "./employee.model.js";
import { Task } from "../task/task.model.js";
import { Attendance } from "../attendance/attendance.model.js";
import { Salary } from "../salary/salary.model.js";

// The employee together with its documents and notes. They are hidden by
// default (select: false in the model), so we ask for them by name here.
export async function findEmployeeWithRecords(ids: EmployeeIds, organizationId: string) {
  return Employee.findOne({
    _id: ids.id,
    organization: organizationId,
  }).select("+documents +notes");
}

// The tasks of one employee that were due inside a period. A cancelled task
// is not counted, because nobody was expected to finish it.
export async function findTasksDueBetween(
  organizationId: string,
  employeeId: mongoose.Types.ObjectId,
  from: Date,
  to: Date,
) {
  return Task.find({
    organization: organizationId,
    assignedTo: employeeId,
    status: { $ne: "cancelled" },
    dueDate: { $gte: from, $lt: to },
  }).select("status dueDate");
}

export async function findAttendanceBetween(
  organizationId: string,
  employeeId: mongoose.Types.ObjectId,
  from: Date,
  to: Date,
) {
  return Attendance.find({
    organization: organizationId,
    employee: employeeId,
    date: { $gte: from, $lt: to },
  });
}

// The days of one employee that were marked late, newest day first.
export async function findLateDaysBetween(
  organizationId: string,
  employeeId: mongoose.Types.ObjectId,
  from: Date,
  to: Date,
) {
  return Attendance.find({
    organization: organizationId,
    employee: employeeId,
    isLate: true,
    date: { $gte: from, $lt: to },
  })
    .select("date checkIn")
    .sort({ date: -1 });
}

export async function findSalaryOfEmployee(
  organizationId: string,
  employeeId: mongoose.Types.ObjectId,
) {
  return Salary.findOne({
    organization: organizationId,
    employee: employeeId,
  });
}

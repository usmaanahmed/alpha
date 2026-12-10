import express from "express";
import authRoutes from "./auth/auth.routes.js";
import organizationRoutes from "./organization/organization.routes.js";
import roleRoutes from "./role/role.routes.js";
import departmentRoutes from "./department/department.routes.js";
import employeeRoutes from "./employee/employee.routes.js";
import teamRoutes from "./team/team.routes.js";
import taskRoutes from "./task/task.routes.js";
import meetingRoutes from "./meeting/meeting.routes.js";
import meetingTypeRoutes from "./meetingType/meetingType.routes.js";
import taskTypeRoutes from "./taskType/taskType.routes.js";
import holidayRoutes from "./holiday/holiday.routes.js";
import leaveTypeRoutes from "./leaveType/leaveType.routes.js";
import leaveRoutes from "./leave/leave.routes.js";
import attendanceRoutes from "./attendance/attendance.routes.js";
import chequeRoutes from "./cheque/cheque.routes.js";
import salaryRoutes from "./salary/salary.routes.js";
import payrollRoutes from "./payroll/payroll.routes.js";
import loanRoutes from "./loan/loan.routes.js";
import medicalRoutes from "./medical/medical.routes.js";
import loanRequestRoutes from "./loanRequest/loanRequest.routes.js";
import carCompanyRoutes from "./carCompany/carCompany.routes.js";
import taskRequestRoutes from "./taskRequest/taskRequest.routes.js";
import dashboardRoutes from "./dashboard/dashboard.routes.js";
import notificationRoutes from "./notification/notification.routes.js";

const router = express.Router();

// All routes of the app are collected here.
router.use("/auth", authRoutes);
router.use("/organizations", organizationRoutes);
router.use("/roles", roleRoutes);
router.use("/departments", departmentRoutes);
router.use("/employees", employeeRoutes);
router.use("/teams", teamRoutes);
router.use("/tasks", taskRoutes);
router.use("/task-requests", taskRequestRoutes);
router.use("/task-types", taskTypeRoutes);
router.use("/meetings", meetingRoutes);
router.use("/meeting-types", meetingTypeRoutes);

// The HR module.
router.use("/holidays", holidayRoutes);
router.use("/leave-types", leaveTypeRoutes);
router.use("/leaves", leaveRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/salaries", salaryRoutes);
router.use("/payroll", payrollRoutes);

// The finance module.
router.use("/cheques", chequeRoutes);

// The loan management group.
router.use("/loans", loanRoutes);

// The loan requests of the employees and their approval.
router.use("/loan-requests", loanRequestRoutes);
router.use("/car-companies", carCompanyRoutes);

// The medical facility group.
router.use("/medical", medicalRoutes);

// The numbers of the whole workspace, for the dashboard cards.
router.use("/dashboard", dashboardRoutes);

// The bell of the topbar.
router.use("/notifications", notificationRoutes);

export default router;

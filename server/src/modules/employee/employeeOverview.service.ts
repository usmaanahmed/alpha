import type { EmployeeIds, OverviewAccess } from "./employee.types.js";
import * as repository from "./employeeOverview.repository.js";
import type { ServiceActor } from "../../types/service.types.js";
import { todayStart } from "../../utils/date.util.js";
import { readPayrollSettings } from "../../utils/payrollSettings.util.js";
import { calculateSalary, cleanDeductions } from "../../utils/payrollMath.util.js";

// ---------------------------------------------------------------------------
// GET /api/employees/:id/overview
//
// The numbers behind the panels of the employee detail page: performance,
// hours of this week, payroll, documents and notes. Every figure is counted
// here from real records (tasks, attendance, salary), nothing is invented.
// ---------------------------------------------------------------------------

// A score is "tasks finished / tasks that were due", as a percent with one
// decimal. It is null when nothing was due, because "0%" would be a lie: the
// person had no work to finish.
function countScore(completed: number, total: number) {
  if (total === 0) {
    return null;
  }
  return Math.round((completed / total) * 1000) / 10;
}

// The twelve months of one year, each with how many tasks were due and how
// many of them are completed.
function buildPerformance(
  tasks: { status: string; dueDate: Date | null }[],
  year: number,
) {
  const months: { month: number; total: number; completed: number; score: number | null }[] = [];
  for (let month = 1; month <= 12; month++) {
    months.push({ month: month, total: 0, completed: 0, score: null });
  }

  let lastYearTotal = 0;
  let lastYearCompleted = 0;
  let totalTasks = 0;
  let completedTasks = 0;

  tasks.forEach((task) => {
    if (!task.dueDate) {
      return;
    }
    const isCompleted = task.status === "completed";
    const taskYear = task.dueDate.getUTCFullYear();

    if (taskYear === year) {
      const row = months[task.dueDate.getUTCMonth()];
      row.total = row.total + 1;
      totalTasks = totalTasks + 1;
      if (isCompleted) {
        row.completed = row.completed + 1;
        completedTasks = completedTasks + 1;
      }
    }
    else if (taskYear === year - 1) {
      lastYearTotal = lastYearTotal + 1;
      if (isCompleted) {
        lastYearCompleted = lastYearCompleted + 1;
      }
    }
  });

  months.forEach((row) => {
    row.score = countScore(row.completed, row.total);
  });

  return {
    year: year,
    months: months,
    totalTasks: totalTasks,
    completedTasks: completedTasks,
    overallScore: countScore(completedTasks, totalTasks),
    lastYearScore: countScore(lastYearCompleted, lastYearTotal),
  };
}

// The hours worked on each day of this week, Monday to Sunday.
async function buildHours(organizationId: string, employeeId: Parameters<typeof repository.findAttendanceBetween>[1]) {
  const today = todayStart();
  // getUTCDay() is 0 for Sunday, so this turns it into "days since Monday".
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setUTCDate(weekStart.getUTCDate() - daysSinceMonday);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

  const rows = await repository.findAttendanceBetween(organizationId, employeeId, weekStart, weekEnd);

  const days: { date: Date; hours: number }[] = [];
  let totalHours = 0;
  for (let index = 0; index < 7; index++) {
    const day = new Date(weekStart);
    day.setUTCDate(day.getUTCDate() + index);
    const row = rows.find((item) => item.date.getTime() === day.getTime());
    const hours = row ? row.workedHours : 0;
    days.push({ date: day, hours: hours });
    totalHours = totalHours + hours;
  }

  return {
    weekStart: weekStart,
    days: days,
    totalHours: Math.round(totalHours * 100) / 100,
  };
}

// The days this employee came late in this year, with the check in time and
// how many minutes after 09:30 it was.
async function buildLateness(organizationId: string, employeeId: Parameters<typeof repository.findLateDaysBetween>[1]) {
  const today = todayStart();
  const year = today.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const nextYearStart = new Date(Date.UTC(year + 1, 0, 1));

  const rows = await repository.findLateDaysBetween(organizationId, employeeId, yearStart, nextYearStart);

  const days: { date: Date; checkIn: Date | null; minutesLate: number }[] = [];
  let lateThisMonth = 0;

  rows.forEach((row) => {
    // Same office rule as the attendance module: late starts at 09:30.
    let minutesLate = 0;
    if (row.checkIn) {
      const minutesOfDay = row.checkIn.getHours() * 60 + row.checkIn.getMinutes();
      minutesLate = Math.max(0, minutesOfDay - (9 * 60 + 30));
    }
    days.push({ date: row.date, checkIn: row.checkIn, minutesLate: minutesLate });

    if (row.date.getUTCMonth() === today.getUTCMonth()) {
      lateThisMonth = lateThisMonth + 1;
    }
  });

  return {
    year: year,
    lateThisMonth: lateThisMonth,
    lateThisYear: days.length,
    days: days,
  };
}

// The monthly salary of this employee, counted with the same rules as the
// salary module. null when no salary was set yet.
async function buildPayroll(organizationId: string, employeeId: Parameters<typeof repository.findSalaryOfEmployee>[1]) {
  const salary = await repository.findSalaryOfEmployee(organizationId, employeeId);
  if (!salary) {
    return null;
  }
  const settings = await readPayrollSettings(organizationId);
  const deductions = cleanDeductions(salary.deductions);
  // false: a normal month, without the eid bonus.
  const breakdown = calculateSalary(salary.grossSalary, settings, deductions, false);

  return {
    basicSalary: breakdown.basicSalary,
    houseRent: breakdown.houseRent,
    utilities: breakdown.utilities,
    grossSalary: breakdown.grossSalary,
    deductions: {
      loan: breakdown.loan,
      meal: breakdown.meal,
      leave: breakdown.leave,
      tax: breakdown.tax,
    },
    totalDeductions: breakdown.totalDeductions,
    netSalary: breakdown.netSalary,
  };
}

export async function getEmployeeOverview(actor: ServiceActor, ids: EmployeeIds, access: OverviewAccess) {
  // The organization id always comes from the login token.
  const organizationId = String(actor.user?.organizationId);
  const employee = await repository.findEmployeeWithRecords(ids, organizationId);
  if (!employee) {
    return {
      status: "not_found",
      message: "Employee not found",
    };
  }

  // Tasks due this year and last year (last year is for the comparison).
  const year = new Date().getUTCFullYear();
  const from = new Date(Date.UTC(year - 1, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  const tasks = await repository.findTasksDueBetween(organizationId, employee._id, from, to);

  const performance = buildPerformance(tasks, year);
  const hours = await buildHours(organizationId, employee._id);
  const lateness = await buildLateness(organizationId, employee._id);

  // Salary is private: only somebody who may view salaries gets it.
  let payroll = null;
  if (access.canSeePayroll) {
    payroll = await buildPayroll(organizationId, employee._id);
  }

  // Newest first.
  const documents = [...employee.documents].sort(
    (a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime(),
  );
  const notes = [...employee.notes].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );

  return {
    status: "success",
    data: {
      performance: performance,
      hours: hours,
      lateness: lateness,
      canSeePayroll: access.canSeePayroll,
      payroll: payroll,
      documents: documents,
      notes: notes,
      canEdit: access.canEdit,
    },
  };
}

import mongoose from "mongoose";
import readline from "node:readline/promises";
import { connectDatabase } from "../config/database.js";
import { Organization } from "../modules/organization/organization.model.js";
import { Department } from "../modules/department/department.model.js";
import { Role } from "../modules/role/role.model.js";
import { Employee } from "../modules/employee/employee.model.js";
import type { EmploymentType, Gender } from "../modules/employee/employee.model.js";
import { User } from "../modules/user/user.model.js";
import { Salary } from "../modules/salary/salary.model.js";
import { Attendance } from "../modules/attendance/attendance.model.js";
import { LeaveType } from "../modules/leaveType/leaveType.model.js";
import { LeaveBalance } from "../modules/leave/leaveBalance.model.js";
import { LeaveRequest } from "../modules/leave/leave.model.js";
import type { LeaveDay } from "../modules/leave/leave.model.js";
import { Loan } from "../modules/loan/loan.model.js";
import { LoanCollection } from "../modules/loan/loanCollection.model.js";
import { LoanRequest } from "../modules/loanRequest/loanRequest.model.js";
import { MedicalClaim } from "../modules/medical/medical.model.js";
import { Payslip } from "../modules/payroll/payroll.model.js";
import { generatePayroll, markPaid } from "../modules/payroll/payroll.service.js";
import { splitCarPrice } from "../utils/carLoan.util.js";
import { hashPassword } from "../utils/password.util.js";

// Run this file with "npm run seed:test".
//
// It asks in the terminal for the email of the organization, then it saves
// the "IT" department with one manager and five employees inside that
// organization, and gives every one of them three months of mixed history
// so every analysis page has something to show:
//
//   - Attendance : late days (3 late = 1 day off in the payroll), absent
//                  days, half days and days on leave
//   - Leave      : pending, approved, partially approved, rejected and
//                  cancelled requests, plus the leave balances
//   - Loans      : pending, approved and rejected requests, loans with some
//                  installments paid and some still pending
//   - Medical    : pending, approved and rejected claims
//   - Payroll    : old months are paid, one month is only a draft, and the
//                  newest months are NOT generated at all
//
// Everybody logs in with their first name:
//
//   email    : usman@gmail.com
//   password : usman123
//
// The script is safe to run again: it first deletes everything of the six
// people of the previous run (found by their emails) and creates it fresh.
//
// To only delete the old data and save nothing new, run:
//
//   npm run seed:test -- --remove

// A new Date that is a number of months before today. The time is set to
// noon so the date never slips to the day before because of the timezone.
function monthsAgo(months: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setMonth(date.getMonth() - months);
  return date;
}

// "key" is the first name in small letters. Email = key + "@gmail.com" and
// password = key + "123".
//
// "grossSalary" is the monthly salary in PKR. Every person has a different
// joining date and nobody joined more than 2 years (24 months) ago.
interface Person {
  key: string;
  name: string;
  roleName: string;
  designation: string;
  gender: Gender;
  employmentType: EmploymentType;
  phone: string;
  city: string;
  monthsHere: number;
  ageInYears: number;
  grossSalary: number;
}

const DEPARTMENT_NAME = "IT";
const MEAL_DEDUCTION = 5000;

const PEOPLE: Person[] = [
  // The manager
  {
    key: "usman",
    name: "Usmanahmed",
    roleName: "Manager",
    designation: "IT Manager",
    gender: "male",
    employmentType: "full_time",
    phone: "0300-2220001",
    city: "Lahore",
    monthsHere: 23,
    ageInYears: 34,
    grossSalary: 200000,
  },

  // Three employees under 1 lac
  {
    key: "hamza",
    name: "Hamza Ali",
    roleName: "Employee",
    designation: "Support Engineer",
    gender: "male",
    employmentType: "full_time",
    phone: "0300-2220002",
    city: "Lahore",
    monthsHere: 18,
    ageInYears: 25,
    grossSalary: 60000,
  },
  {
    key: "iqra",
    name: "Iqra Shahid",
    roleName: "Employee",
    designation: "QA Tester",
    gender: "female",
    employmentType: "full_time",
    phone: "0300-2220003",
    city: "Faisalabad",
    monthsHere: 14,
    ageInYears: 24,
    grossSalary: 75000,
  },
  {
    key: "faizan",
    name: "Faizan Qureshi",
    roleName: "Employee",
    designation: "Junior Developer",
    gender: "male",
    employmentType: "full_time",
    phone: "0300-2220004",
    city: "Multan",
    monthsHere: 9,
    ageInYears: 23,
    grossSalary: 85000,
  },

  // Two employees over 1 lac
  {
    key: "mehwish",
    name: "Mehwish Anwar",
    roleName: "Employee",
    designation: "Frontend Developer",
    gender: "female",
    employmentType: "full_time",
    phone: "0300-2220005",
    city: "Islamabad",
    monthsHere: 5,
    ageInYears: 27,
    grossSalary: 120000,
  },
  {
    key: "rizwan",
    name: "Rizwan Butt",
    roleName: "Employee",
    designation: "Backend Developer",
    gender: "male",
    employmentType: "full_time",
    phone: "0300-2220006",
    city: "Rawalpindi",
    monthsHere: 2,
    ageInYears: 29,
    grossSalary: 150000,
  },
];

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------
// Attendance days, leave days and medical days are saved as midnight UTC (the
// same way the real screens save them), so these helpers work in UTC too.

const now = new Date();

// Today as midnight UTC, using the day on the clock of this computer.
const TODAY = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

// "2026-12-09". Used to compare two days without looking at the time.
function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function isWeekend(date: Date): boolean {
  const weekday = date.getUTCDay();
  return weekday === 0 || weekday === 6;
}

// The Monday of the current week, then a number of weeks back (a negative
// number goes forward into the future).
function mondayOfWeek(weeksBack: number): Date {
  const weekday = TODAY.getUTCDay();
  let daysSinceMonday = weekday - 1;

  if (weekday === 0) {
    daysSinceMonday = 6;
  }

  return addDays(TODAY, -daysSinceMonday - weeksBack * 7);
}

// The year and month (1 to 12) of "N months back". 0 is this month.
function yearAndMonth(monthsBack: number) {
  const date = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

// A day of a month, at noon on the local clock. Used for loan dates.
function localDay(monthsBack: number, dayOfMonth: number): Date {
  return new Date(now.getFullYear(), now.getMonth() - monthsBack, dayOfMonth, 12, 0, 0, 0);
}

// A day of a month, at noon UTC. Used for medical claim dates.
function utcNoon(monthsBack: number, dayOfMonth: number): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth() - monthsBack, dayOfMonth, 12, 0, 0, 0));
}

// The working days (Monday to Friday) of one month that are already over:
// not before the joining day and never today or later.
function workingDaysOfMonth(monthsBack: number, joiningDate: Date): Date[] {
  const { year, month } = yearAndMonth(monthsBack);
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const firstDayOfNextMonth = new Date(Date.UTC(year, month, 1));
  const joiningDay = new Date(
    Date.UTC(joiningDate.getFullYear(), joiningDate.getMonth(), joiningDate.getDate())
  );

  const days: Date[] = [];
  let day = firstDay;

  while (day < firstDayOfNextMonth && day < TODAY) {
    if (!isWeekend(day) && day >= joiningDay) {
      days.push(day);
    }

    day = addDays(day, 1);
  }

  return days;
}

// A moment on a given day at the given clock time (local clock, because the
// late rule "after 09:30" is read on the local clock too).
function clockTime(day: Date, hour: number, minute: number): Date {
  return new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour, minute, 0, 0);
}

// ---------------------------------------------------------------------------
// The attendance story of every person
// ---------------------------------------------------------------------------
// Each list has 4 numbers: 3 months ago, 2 months ago, last month, this month.
//
// late   : days the person checked in after 09:30. Every 3 late days cost
//          one day of salary in the payroll ("3 late = 1 absent").
// absent : days the HR marked as absent (one day of salary each).
// half   : half days (checked in after 12:00).
interface AttendanceStory {
  late: number[];
  absent: number[];
  half: number[];
}

const STORIES: Record<string, AttendanceStory> = {
  usman: { late: [0, 1, 0, 1], absent: [0, 0, 0, 0], half: [0, 0, 1, 0] },
  hamza: { late: [4, 6, 7, 3], absent: [1, 0, 2, 1], half: [0, 1, 0, 0] },
  iqra: { late: [2, 2, 1, 1], absent: [0, 3, 1, 2], half: [1, 0, 2, 0] },
  faizan: { late: [3, 0, 3, 1], absent: [0, 1, 0, 0], half: [3, 4, 1, 2] },
  mehwish: { late: [3, 3, 6, 2], absent: [0, 0, 1, 0], half: [0, 0, 0, 1] },
  rizwan: { late: [0, 3, 1, 0], absent: [0, 0, 0, 1], half: [0, 0, 1, 0] },
};

// Pick "count" free days of a month for one kind of day (late, absent...).
// It starts at one position of the month and jumps "step" days each time, so
// the kinds are spread through the month. A day that is taken already is
// skipped. The picked days are written into the "used" list.
function pickDays(
  count: number,
  startIndex: number,
  step: number,
  used: string[],
  days: Date[]
): Date[] {
  const picked: Date[] = [];
  let index = startIndex;

  for (let round = 0; round < count; round++) {
    // Move forward until a day that is still free.
    let tries = 0;

    while (tries < days.length && used[index % days.length] !== "") {
      index = index + 1;
      tries = tries + 1;
    }

    if (tries >= days.length) {
      break;
    }

    const position = index % days.length;
    used[position] = "taken";
    picked.push(days[position]);
    index = index + step;
  }

  return picked;
}

// One attendance row, ready to be saved.
interface AttendanceRowData {
  date: Date;
  checkIn: Date | null;
  checkOut: Date | null;
  workedHours: number;
  status: "present" | "absent" | "half_day" | "on_leave";
  isLate: boolean;
  remarks: string;
}

function hoursBetween(from: Date, to: Date): number {
  return Math.round(((to.getTime() - from.getTime()) / 3600000) * 100) / 100;
}

// Builds the attendance of one person for the last 3 months and this month.
// "leaveDays" are the approved leave days: those become "on_leave" rows.
function buildAttendance(person: Person, leaveDayKeys: string[]): AttendanceRowData[] {
  const story = STORIES[person.key];
  const joiningDate = monthsAgo(person.monthsHere);
  const rows: AttendanceRowData[] = [];

  for (let slot = 0; slot < 4; slot++) {
    const monthsBack = 3 - slot;
    const allDays = workingDaysOfMonth(monthsBack, joiningDate);

    // The days of approved leave are on_leave, the others are still free.
    const freeDays: Date[] = [];

    for (const day of allDays) {
      if (leaveDayKeys.includes(dayKey(day))) {
        rows.push({
          date: day,
          checkIn: null,
          checkOut: null,
          workedHours: 0,
          status: "on_leave",
          isLate: false,
          remarks: "On approved leave",
        });
      } else {
        freeDays.push(day);
      }
    }

    // Choose which free days are late, absent and half days.
    const used: string[] = freeDays.map(() => "");
    const lateDays = pickDays(story.late[slot], 0, 2, used, freeDays);
    const absentDays = pickDays(story.absent[slot], 1, 5, used, freeDays);
    const halfDays = pickDays(story.half[slot], 3, 4, used, freeDays);

    const lateKeys = lateDays.map((day) => dayKey(day));
    const absentKeys = absentDays.map((day) => dayKey(day));
    const halfKeys = halfDays.map((day) => dayKey(day));

    for (let i = 0; i < freeDays.length; i++) {
      const day = freeDays[i];
      const key = dayKey(day);

      if (absentKeys.includes(key)) {
        rows.push({
          date: day,
          checkIn: null,
          checkOut: null,
          workedHours: 0,
          status: "absent",
          isLate: false,
          remarks: "Marked absent by HR",
        });
      } else if (halfKeys.includes(key)) {
        const checkIn = clockTime(day, 12, 30);
        const checkOut = clockTime(day, 17, 30);
        rows.push({
          date: day,
          checkIn: checkIn,
          checkOut: checkOut,
          workedHours: hoursBetween(checkIn, checkOut),
          status: "half_day",
          isLate: false,
          remarks: "",
        });
      } else if (lateKeys.includes(key)) {
        // Between 09:35 and 10:50, never before 09:30.
        const checkIn = clockTime(day, 9 + (i % 2), 35 + (i % 4) * 5);
        const checkOut = clockTime(day, 18, 0);
        rows.push({
          date: day,
          checkIn: checkIn,
          checkOut: checkOut,
          workedHours: hoursBetween(checkIn, checkOut),
          status: "present",
          isLate: true,
          remarks: "",
        });
      } else {
        // On time: between 08:50 and 09:19. A minute above 59 simply rolls
        // over into the next hour (8:70 is 9:10).
        const checkIn = clockTime(day, 8, 50 + ((i * 7) % 30));
        const checkOut = clockTime(day, 17, 45 + (i % 3) * 5);
        rows.push({
          date: day,
          checkIn: checkIn,
          checkOut: checkOut,
          workedHours: hoursBetween(checkIn, checkOut),
          status: "present",
          isLate: false,
          remarks: "",
        });
      }
    }
  }

  return rows;
}

// ---------------------------------------------------------------------------
// The leave requests
// ---------------------------------------------------------------------------
type LeaveKind = "annual" | "sick";
type LeaveStatus = "pending" | "approved" | "partially_approved" | "rejected" | "cancelled";

// "weeksBack" and "dayOffset" place the first day: the Monday of that week
// plus the offset (0 = Monday ... 4 = Friday). A negative weeksBack is a week
// in the future. "workingDays" is the number of days asked for.
interface LeaveSpec {
  key: string;
  kind: LeaveKind;
  weeksBack: number;
  dayOffset: number;
  workingDays: number;
  status: LeaveStatus;
  reason: string;
  // The answer of the manager (for a rejection it is always written).
  note: string;
}

const LEAVES: LeaveSpec[] = [
  { key: "usman", kind: "annual", weeksBack: 5, dayOffset: 1, workingDays: 2, status: "approved", reason: "Family function", note: "" },

  { key: "hamza", kind: "sick", weeksBack: 7, dayOffset: 2, workingDays: 2, status: "approved", reason: "Fever and flu", note: "Get well soon" },
  { key: "hamza", kind: "annual", weeksBack: 2, dayOffset: 0, workingDays: 3, status: "partially_approved", reason: "Out of city for a family visit", note: "Last day rejected because of the release" },
  { key: "hamza", kind: "annual", weeksBack: -1, dayOffset: 0, workingDays: 5, status: "pending", reason: "Cousin's wedding", note: "" },

  { key: "iqra", kind: "sick", weeksBack: 5, dayOffset: 3, workingDays: 1, status: "approved", reason: "Migraine", note: "" },
  { key: "iqra", kind: "annual", weeksBack: 3, dayOffset: 0, workingDays: 4, status: "rejected", reason: "Personal trip", note: "Two team members are already on leave in those days" },
  { key: "iqra", kind: "annual", weeksBack: 1, dayOffset: 1, workingDays: 2, status: "cancelled", reason: "Visit to the bank", note: "" },

  { key: "faizan", kind: "annual", weeksBack: 6, dayOffset: 0, workingDays: 5, status: "approved", reason: "Hometown visit", note: "" },
  { key: "faizan", kind: "annual", weeksBack: 2, dayOffset: 0, workingDays: 6, status: "approved", reason: "Brother's wedding trip", note: "Enjoy" },
  { key: "faizan", kind: "sick", weeksBack: 0, dayOffset: 3, workingDays: 2, status: "pending", reason: "Dental treatment", note: "" },

  { key: "mehwish", kind: "annual", weeksBack: 12, dayOffset: 2, workingDays: 2, status: "approved", reason: "Personal work", note: "" },
  { key: "mehwish", kind: "annual", weeksBack: 9, dayOffset: 0, workingDays: 5, status: "approved", reason: "Family trip to Hunza", note: "" },
  { key: "mehwish", kind: "sick", weeksBack: 4, dayOffset: 0, workingDays: 2, status: "rejected", reason: "Back pain", note: "Please attach the medical certificate and apply again" },
  { key: "mehwish", kind: "sick", weeksBack: 0, dayOffset: 1, workingDays: 1, status: "approved", reason: "Food poisoning", note: "" },

  { key: "rizwan", kind: "sick", weeksBack: 3, dayOffset: 1, workingDays: 1, status: "approved", reason: "Stomach pain", note: "" },
  { key: "rizwan", kind: "annual", weeksBack: -2, dayOffset: 0, workingDays: 3, status: "pending", reason: "Passport office visit", note: "" },
];

// The Monday-to-Friday days of a leave, counted from its first day.
function leaveWorkingDays(firstDay: Date, count: number): Date[] {
  const days: Date[] = [];
  let day = firstDay;

  while (days.length < count) {
    if (!isWeekend(day)) {
      days.push(day);
    }

    day = addDays(day, 1);
  }

  return days;
}

// The days of a leave that are really taken. A pending, rejected or cancelled
// request takes no day.
function takenLeaveDays(spec: LeaveSpec): Date[] {
  const firstDay = addDays(mondayOfWeek(spec.weeksBack), spec.dayOffset);
  const days = leaveWorkingDays(firstDay, spec.workingDays);

  if (spec.status === "approved") {
    return days;
  }

  if (spec.status === "partially_approved") {
    // The last day is the rejected one.
    return days.slice(0, days.length - 1);
  }

  return [];
}

// ---------------------------------------------------------------------------
// Remove the data of a previous run
// ---------------------------------------------------------------------------
async function removeOldData(seedEmails: string[]) {
  const oldEmployees = await Employee.find({ email: { $in: seedEmails } });
  const oldIds = oldEmployees.map((employee) => employee._id as mongoose.Types.ObjectId);

  if (oldIds.length > 0) {
    await Attendance.deleteMany({ employee: { $in: oldIds } });
    await LeaveRequest.deleteMany({ employee: { $in: oldIds } });
    await LeaveBalance.deleteMany({ employee: { $in: oldIds } });
    await Payslip.deleteMany({ employee: { $in: oldIds } });
    await LoanCollection.deleteMany({ employee: { $in: oldIds } });
    await Loan.deleteMany({ employee: { $in: oldIds } });
    await LoanRequest.deleteMany({ employee: { $in: oldIds } });
    await MedicalClaim.deleteMany({ employee: { $in: oldIds } });
    await Salary.deleteMany({ employee: { $in: oldIds } });
    await Employee.deleteMany({ _id: { $in: oldIds } });
  }

  // The login accounts are found by the email, so an account without its
  // employee is removed too.
  await User.deleteMany({ email: { $in: seedEmails } });

  console.log("Removed the old data of " + oldIds.length + " people.");
}

async function seedTest() {
  const seedEmails = PEOPLE.map((person) => person.key + "@gmail.com");

  // -------------------------------------------------------------------
  // "--remove": delete the old data and stop
  // -------------------------------------------------------------------
  if (process.argv.includes("--remove")) {
    await connectDatabase();
    await removeOldData(seedEmails);
    await mongoose.disconnect();
    return;
  }

  // -------------------------------------------------------------------
  // 1) Ask which organization gets the data
  // -------------------------------------------------------------------
  const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const typedEmail = await terminal.question("Organization email: ");
  terminal.close();

  const organizationEmail = typedEmail.trim().toLowerCase();

  if (organizationEmail === "") {
    console.log("No email typed. Nothing was saved.");
    return;
  }

  await connectDatabase();

  const organization = await Organization.findOne({ email: organizationEmail });

  if (!organization) {
    console.log("No organization found with the email: " + organizationEmail);
    await mongoose.disconnect();
    return;
  }

  const orgId = organization._id as mongoose.Types.ObjectId;
  const orgIdText = String(orgId);

  console.log("");
  console.log("Seeding test data for organization:", organization.name);

  // -------------------------------------------------------------------
  // 2) The IT department (an existing one is used as it is)
  // -------------------------------------------------------------------
  let department = await Department.findOne({
    organization: orgId,
    name: DEPARTMENT_NAME,
  });

  if (department) {
    console.log("Department already there:", DEPARTMENT_NAME);
  } else {
    department = await Department.create({
      name: DEPARTMENT_NAME,
      description: "Looks after the computers, software and network.",
      organization: orgId,
      status: "active",
    });
    console.log("Created department:", DEPARTMENT_NAME);
  }

  const departmentId = department._id as mongoose.Types.ObjectId;

  // -------------------------------------------------------------------
  // 3) The roles of this organization
  // -------------------------------------------------------------------
  const roles = await Role.find({ organization: orgId, status: "active" });

  if (roles.length === 0) {
    console.log(
      "This organization has no active role. Add the roles first, then run this seed again."
    );
    await mongoose.disconnect();
    return;
  }

  // The role with this name. If the organization does not have it we use
  // its first active role, so the seed still runs.
  function roleIdFor(roleName: string) {
    const found = roles.find(
      (role) => role.name.toLowerCase() === roleName.toLowerCase()
    );

    if (!found) {
      console.log(
        "Role '" + roleName + "' not found, using '" + roles[0].name + "'."
      );
      return roles[0]._id as mongoose.Types.ObjectId;
    }

    return found._id as mongoose.Types.ObjectId;
  }

  // -------------------------------------------------------------------
  // 4) Remove the data of a previous run
  // -------------------------------------------------------------------
  await removeOldData(seedEmails);

  // -------------------------------------------------------------------
  // 5) Create every person: employee + login account + salary
  // -------------------------------------------------------------------
  console.log("");
  console.log("  NAME            EMAIL                 PASSWORD    ROLE      SALARY");

  // The id of every person we created, found by their key.
  const employeeIds: Record<string, mongoose.Types.ObjectId> = {};
  let created = 0;

  for (const person of PEOPLE) {
    const email = person.key + "@gmail.com";
    const password = person.key + "123";

    // A login email is unique over the whole database.
    const emailTaken = await User.findOne({ email: email });

    if (emailTaken) {
      console.log("Skipped " + person.name + ": " + email + " is already used.");
      continue;
    }

    const employee = await Employee.create({
      name: person.name,
      email: email,
      phone: person.phone,
      organization: orgId,
      department: departmentId,
      role: roleIdFor(person.roleName),
      status: "active",
      photo: "",
      designation: person.designation,
      employmentType: person.employmentType,
      joiningDate: monthsAgo(person.monthsHere),
      dateOfBirth: monthsAgo(person.ageInYears * 12),
      gender: person.gender,
      city: person.city,
      exitDate: null,
      exitReason: "",
    });

    await User.create({
      name: person.name,
      email: email,
      password: await hashPassword(password),
      role: "employee",
      organization: orgId,
      employee: employee._id,
      isActive: true,
    });

    // Only the gross salary and the meal deduction are saved. The other
    // deductions stay at their default of 0.
    await Salary.create({
      organization: orgId,
      employee: employee._id,
      grossSalary: person.grossSalary,
      deductions: {
        meal: { mode: "amount", value: MEAL_DEDUCTION },
      },
    });

    employeeIds[person.key] = employee._id as mongoose.Types.ObjectId;
    created = created + 1;

    console.log(
      "  " +
        person.name.padEnd(16) +
        email.padEnd(22) +
        password.padEnd(12) +
        person.roleName.padEnd(10) +
        person.grossSalary
    );
  }

  console.log("");
  console.log("People created:", created);

  if (created < PEOPLE.length) {
    console.log("Some people were skipped, so the history is not saved. Fix the emails and run again.");
    await mongoose.disconnect();
    return;
  }

  // -------------------------------------------------------------------
  // 6) Leave types, leave requests and leave balances
  // -------------------------------------------------------------------
  // The payroll takes half days from the leave type with "annual" in its
  // name, so an organization without one gets "Annual Leave" here.
  async function findOrCreateLeaveType(wordInName: string, newName: string, days: number) {
    const existing = await LeaveType.findOne({
      organization: orgId,
      name: new RegExp(wordInName, "i"),
    });

    if (existing) {
      return existing;
    }

    return LeaveType.create({
      name: newName,
      organization: orgId,
      daysPerYear: days,
      isPaid: true,
      description: "Created by the test seed.",
    });
  }

  const annualType = await findOrCreateLeaveType("annual", "Annual Leave", 14);
  const sickType = await findOrCreateLeaveType("sick", "Sick Leave", 8);

  // Every approved leave day of every person, so the attendance can show
  // "on leave" on those days.
  const leaveDayKeysOfPerson: Record<string, string[]> = {};
  const usedAnnualDays: Record<string, number> = {};
  const usedSickDays: Record<string, number> = {};

  for (const person of PEOPLE) {
    leaveDayKeysOfPerson[person.key] = [];
    usedAnnualDays[person.key] = 0;
    usedSickDays[person.key] = 0;
  }

  let leaveCount = 0;

  for (const spec of LEAVES) {
    const firstDay = addDays(mondayOfWeek(spec.weeksBack), spec.dayOffset);
    const askedDays = leaveWorkingDays(firstDay, spec.workingDays);
    const lastDay = askedDays[askedDays.length - 1];
    const takenDays = takenLeaveDays(spec);

    // One line per asked day: taken, or rejected.
    const leaveDays: LeaveDay[] = [];

    if (spec.status === "approved" || spec.status === "partially_approved" || spec.status === "rejected") {
      for (const day of askedDays) {
        const isTaken = takenDays.some((taken) => dayKey(taken) === dayKey(day));

        if (isTaken) {
          leaveDays.push({ date: day, status: "approved", reason: "" });
        } else {
          leaveDays.push({ date: day, status: "rejected", reason: spec.note });
        }
      }
    }

    // When the request was sent: 3 days before it starts, but never later
    // than now.
    let sentAt = addDays(firstDay, -3);

    if (sentAt > now) {
      sentAt = now;
    }

    // The history of what the manager did.
    const approvalHistory = [];

    if (spec.status === "cancelled") {
      approvalHistory.push({
        actorName: PEOPLE.find((person) => person.key === spec.key)?.name || "",
        actorRole: "Employee",
        action: "cancelled",
        note: "",
        days: 0,
        references: [],
        at: addDays(sentAt, 1),
      });
    } else if (spec.status !== "pending") {
      approvalHistory.push({
        actorName: "Usmanahmed",
        actorRole: "Manager",
        action: spec.status,
        note: spec.note,
        days: takenDays.length,
        references: [],
        at: addDays(sentAt, 1),
      });
    }

    let reviewedAt: Date | null = null;
    let reviewRemarks = "";

    if (spec.status !== "pending" && spec.status !== "cancelled") {
      reviewedAt = addDays(sentAt, 1);
      reviewRemarks = spec.note;
    }

    await LeaveRequest.create({
      organization: orgId,
      employee: employeeIds[spec.key],
      department: departmentId,
      leaveType: spec.kind === "annual" ? annualType._id : sickType._id,
      fromDate: firstDay,
      toDate: lastDay,
      requestedDays: askedDays.length,
      approvedDays: takenDays.length,
      totalDays: askedDays.length,
      leaveDays: leaveDays,
      excludeWeekends: true,
      excludeHolidays: true,
      reason: spec.reason,
      status: spec.status,
      approvalHistory: approvalHistory,
      reviewedAt: reviewedAt,
      reviewRemarks: reviewRemarks,
      createdAt: sentAt,
    });

    // The taken days count in the balance and show as "on leave".
    for (const day of takenDays) {
      leaveDayKeysOfPerson[spec.key].push(dayKey(day));
    }

    if (spec.kind === "annual") {
      usedAnnualDays[spec.key] = usedAnnualDays[spec.key] + takenDays.length;
    } else {
      usedSickDays[spec.key] = usedSickDays[spec.key] + takenDays.length;
    }

    leaveCount = leaveCount + 1;
  }

  // The balance rows of this year. The half days of the payroll are taken
  // from the annual balance later, when the payroll is generated.
  for (const person of PEOPLE) {
    await LeaveBalance.create({
      organization: orgId,
      employee: employeeIds[person.key],
      leaveType: annualType._id,
      year: now.getFullYear(),
      allocated: annualType.daysPerYear,
      used: usedAnnualDays[person.key],
    });

    await LeaveBalance.create({
      organization: orgId,
      employee: employeeIds[person.key],
      leaveType: sickType._id,
      year: now.getFullYear(),
      allocated: sickType.daysPerYear,
      used: usedSickDays[person.key],
    });
  }

  console.log("Leave requests saved:", leaveCount);

  // -------------------------------------------------------------------
  // 7) Attendance (3 months back until yesterday)
  // -------------------------------------------------------------------
  let attendanceCount = 0;

  for (const person of PEOPLE) {
    const rows = buildAttendance(person, leaveDayKeysOfPerson[person.key]);
    const documents = rows.map((row) => ({
      organization: orgId,
      employee: employeeIds[person.key],
      department: departmentId,
      date: row.date,
      checkIn: row.checkIn,
      checkOut: row.checkOut,
      workedHours: row.workedHours,
      status: row.status,
      isLate: row.isLate,
      remarks: row.remarks,
    }));

    await Attendance.insertMany(documents);
    attendanceCount = attendanceCount + documents.length;
  }

  console.log("Attendance rows saved:", attendanceCount);

  // -------------------------------------------------------------------
  // 8) Loans
  // -------------------------------------------------------------------
  const managerName = "Usmanahmed";

  // A request that is still waiting for an answer.
  async function savePendingRequest(key: string, amount: number, daysAgo: number) {
    await LoanRequest.create({
      organization: orgId,
      employee: employeeIds[key],
      loanType: "normal",
      amount: amount,
      months: 12,
      employeeMonthly: Math.round((amount / 12) * 100) / 100,
      status: "pending",
      createdAt: new Date(now.getTime() - daysAgo * 86400000),
    });
  }

  // A rejected request always has the reason.
  async function saveRejectedRequest(key: string, amount: number, daysAgo: number, reason: string) {
    const askedAt = new Date(now.getTime() - daysAgo * 86400000);

    await LoanRequest.create({
      organization: orgId,
      employee: employeeIds[key],
      loanType: "normal",
      amount: amount,
      months: 12,
      employeeMonthly: Math.round((amount / 12) * 100) / 100,
      status: "rejected",
      decisionNote: reason,
      decidedAt: new Date(askedAt.getTime() + 86400000),
      decidedByName: managerName,
      createdAt: askedAt,
    });
  }

  // An approved request makes the real loan, like the approve button does.
  // The installments are counted from the loan date.
  async function saveApprovedLoan(key: string, amount: number, loanDate: Date, fromRequest: boolean) {
    const monthly = Math.round((amount / 12) * 100) / 100;

    const loan = await Loan.create({
      organization: orgId,
      employee: employeeIds[key],
      amount: amount,
      installmentMonths: 12,
      monthlyInstallment: monthly,
      loanDate: loanDate,
      createdAt: loanDate,
    });

    if (fromRequest) {
      await LoanRequest.create({
        organization: orgId,
        employee: employeeIds[key],
        loanType: "normal",
        amount: amount,
        months: 12,
        employeeMonthly: monthly,
        status: "approved",
        decisionNote: "Approved",
        decidedAt: loanDate,
        decidedByName: managerName,
        loan: loan._id,
        createdAt: new Date(loanDate.getTime() - 86400000),
      });
    }

    return loan;
  }

  // Hamza: a loan of Sep 10. Sep and Oct are paid by the payroll, November
  // is only a draft payslip and December is still open.
  await saveApprovedLoan("hamza", 120000, localDay(3, 10), true);

  // Iqra: a loan of Oct 5 (Oct is paid, Nov is not collected yet), a new
  // request that waits, and an old request that was rejected.
  await saveApprovedLoan("iqra", 60000, localDay(2, 5), true);
  await savePendingRequest("iqra", 40000, 2);
  await saveRejectedRequest("iqra", 150000, 120, "Please finish one year in the company first");

  // Faizan: a loan typed in by the admin (no request), one waiting request
  // and one rejected request.
  await saveApprovedLoan("faizan", 36000, localDay(2, 20), false);
  await savePendingRequest("faizan", 100000, 1);
  await saveRejectedRequest("faizan", 200000, 40, "The amount is too high for the current salary");

  // Mehwish: a big loan from before this software. July and August were
  // paid before (saved as old payments), September and October by payroll.
  const mehwishLoan = await saveApprovedLoan("mehwish", 180000, localDay(5, 15), true);

  for (const monthsBack of [5, 4]) {
    const { year, month } = yearAndMonth(monthsBack);

    await LoanCollection.create({
      organization: orgId,
      loan: mehwishLoan._id,
      employee: employeeIds["mehwish"],
      year: year,
      month: month,
      amount: 15000,
    });
  }

  // Rizwan: only a new request that waits.
  await savePendingRequest("rizwan", 80000, 3);

  // Usman (the manager): a car loan approved on the 1st of two months ago,
  // and a normal loan request that waits.
  // Only the employee's half of the financed amount is a real loan.
  const carPrice = 4000000;
  const carSplit = splitCarPrice(carPrice);
  const carLoanDate = localDay(2, 1);

  const carLoan = await Loan.create({
    organization: orgId,
    employee: employeeIds["usman"],
    amount: carSplit.employeeFinancedAmount,
    installmentMonths: 60,
    monthlyInstallment: carSplit.employeeMonthly,
    loanDate: carLoanDate,
    createdAt: carLoanDate,
  });

  await LoanRequest.create({
    organization: orgId,
    employee: employeeIds["usman"],
    loanType: "car",
    amount: carPrice,
    months: 60,
    ...carSplit,
    status: "approved",
    decisionNote: "Approved",
    decidedAt: carLoanDate,
    decidedByName: "Admin",
    loan: carLoan._id,
    createdAt: new Date(carLoanDate.getTime() - 86400000),
  });

  await savePendingRequest("usman", 300000, 1);

  console.log("Loans saved.");

  // -------------------------------------------------------------------
  // 9) Medical claims
  // -------------------------------------------------------------------
  interface ClaimSpec {
    key: string;
    amount: number;
    monthsBack: number;
    dayOfMonth: number;
    status: "pending" | "approved" | "rejected";
    requestedBy: "admin" | "employee";
    note: string;
    decisionNote: string;
  }

  const CLAIMS: ClaimSpec[] = [
    { key: "usman", amount: 40000, monthsBack: 3, dayOfMonth: 15, status: "approved", requestedBy: "admin", note: "Dental surgery", decisionNote: "" },

    { key: "hamza", amount: 12000, monthsBack: 2, dayOfMonth: 12, status: "approved", requestedBy: "employee", note: "Fever treatment and tests", decisionNote: "Approved" },
    { key: "hamza", amount: 30000, monthsBack: 1, dayOfMonth: 10, status: "rejected", requestedBy: "employee", note: "Eye operation", decisionNote: "Bills are not clear. Attach the original receipts and apply again." },
    { key: "hamza", amount: 8000, monthsBack: 0, dayOfMonth: 4, status: "pending", requestedBy: "employee", note: "Back pain physiotherapy", decisionNote: "" },

    { key: "iqra", amount: 15000, monthsBack: 3, dayOfMonth: 20, status: "approved", requestedBy: "employee", note: "Allergy treatment", decisionNote: "Approved" },
    { key: "iqra", amount: 6000, monthsBack: 1, dayOfMonth: 25, status: "pending", requestedBy: "employee", note: "Medicines", decisionNote: "" },

    { key: "faizan", amount: 100000, monthsBack: 2, dayOfMonth: 5, status: "rejected", requestedBy: "employee", note: "Cosmetic treatment", decisionNote: "This treatment is not covered by the medical policy" },
    { key: "faizan", amount: 20000, monthsBack: 1, dayOfMonth: 14, status: "approved", requestedBy: "employee", note: "Dengue treatment", decisionNote: "Approved" },

    { key: "mehwish", amount: 25000, monthsBack: 2, dayOfMonth: 18, status: "approved", requestedBy: "employee", note: "Hospital visit", decisionNote: "Approved" },
    { key: "mehwish", amount: 18000, monthsBack: 0, dayOfMonth: 2, status: "approved", requestedBy: "admin", note: "Eye glasses", decisionNote: "" },
    { key: "mehwish", amount: 9000, monthsBack: 0, dayOfMonth: 6, status: "pending", requestedBy: "employee", note: "Blood tests", decisionNote: "" },

    { key: "rizwan", amount: 5000, monthsBack: 1, dayOfMonth: 27, status: "pending", requestedBy: "employee", note: "Doctor visit", decisionNote: "" },
    { key: "rizwan", amount: 7500, monthsBack: 0, dayOfMonth: 3, status: "approved", requestedBy: "employee", note: "Medicines after an infection", decisionNote: "Approved" },
  ];

  for (const claim of CLAIMS) {
    const claimDate = utcNoon(claim.monthsBack, claim.dayOfMonth);
    let decidedAt: Date | null = null;
    let decidedByName = "";

    // An answer (approved or rejected) one day after the claim, by the manager.
    if (claim.status !== "pending" && claim.requestedBy === "employee") {
      decidedAt = addDays(claimDate, 1);
      decidedByName = managerName;
    }

    await MedicalClaim.create({
      organization: orgId,
      employee: employeeIds[claim.key],
      amount: claim.amount,
      claimDate: claimDate,
      year: claimDate.getUTCFullYear(),
      note: claim.note,
      status: claim.status,
      requestedBy: claim.requestedBy,
      decisionNote: claim.decisionNote,
      decidedAt: decidedAt,
      decidedByName: decidedByName,
      createdAt: claimDate,
    });
  }

  console.log("Medical claims saved:", CLAIMS.length);

  // -------------------------------------------------------------------
  // 10) Payroll (made with the real payroll code)
  // -------------------------------------------------------------------
  // The oldest month is first, because a paid payslip collects its loan
  // installment and the next month reads that.
  //
  //   3 months ago : everybody is paid
  //   2 months ago : four people are paid, Faizan and Rizwan stay a DRAFT
  //   last month   : Usman is paid, Hamza is a DRAFT, the others have NO
  //                  payslip at all
  //   this month   : no payslip at all
  const PAYROLL_PLAN = [
    {
      monthsBack: 3,
      generateFor: ["usman", "hamza", "iqra", "faizan", "mehwish"],
      paidFor: ["usman", "hamza", "iqra", "faizan", "mehwish"],
    },
    {
      monthsBack: 2,
      generateFor: ["usman", "hamza", "iqra", "faizan", "mehwish", "rizwan"],
      paidFor: ["usman", "hamza", "iqra", "mehwish"],
    },
    {
      monthsBack: 1,
      generateFor: ["usman", "hamza"],
      paidFor: ["usman"],
    },
  ];

  console.log("");

  for (const step of PAYROLL_PLAN) {
    const { year, month } = yearAndMonth(step.monthsBack);
    const idsToGenerate = step.generateFor.map((key) => String(employeeIds[key]));

    const result = await generatePayroll(
      orgIdText,
      { year: year, month: month, includeEidBonus: false },
      idsToGenerate
    );

    console.log("Payroll " + month + "/" + year + ": " + result.message);

    for (const key of step.paidFor) {
      const payslip = await Payslip.findOne({
        organization: orgId,
        employee: employeeIds[key],
        year: year,
        month: month,
      });

      if (!payslip) {
        continue;
      }

      const paid = await markPaid(orgIdText, String(payslip._id));

      if (paid.status !== "success") {
        console.log("  Could not mark " + key + " as paid: " + paid.message);
      }
    }
  }

  console.log("");
  console.log("Done. Log in with any email above (password = first name + 123).");
  console.log("");

  await mongoose.disconnect();
}

seedTest();

import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  Cake,
  User,
  GraduationCap,
  LogOut,
  Pencil,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MyProfileFormDialog } from "@/components/employees/MyProfileFormDialog";
import { Card } from "@/components/ui/card";
import { FullPageLoader } from "@/components/common/FullPageLoader";
import { EmployeeLeaveDonuts } from "@/components/employees/EmployeeLeaveDonuts";
import { EmployeeAttendanceCalendar } from "@/components/employees/EmployeeAttendanceCalendar";
import { LateArrivalsCard } from "@/components/hr/LateArrivalsCard";
import { EmployeeLoansSection } from "@/components/employees/EmployeeLoansSection";
import { EmployeeMedicalSection } from "@/components/employees/EmployeeMedicalSection";
import {
  EmployeePerformanceCard,
  EmployeeHoursCard,
  EmployeeDocumentsCard,
  EmployeeNotesCard,
  EmployeePayrollCard,
} from "@/components/employees/EmployeeOverviewPanels";
import {
  useEmployee,
  useEmployeeAttendance,
  useEmployeeOverview,
  useEmployeeLeaveBalance,
} from "@/hooks/useEmployees";
import { useAuth } from "@/context/AuthContext";
import { getModuleBase } from "@/types/auth.types";
import { getPhotoUrl, getInitials } from "@/lib/photo";
import { formatDay } from "@/lib/date";

// The four employment types written the way a person reads them.
const EMPLOYMENT_TYPE_LABEL: Record<string, string> = {
  full_time: "Full-Time",
  part_time: "Part-Time",
  intern: "Intern",
  contract: "Contract",
};

// The detail page of one employee: a header with the profile on top, then a
// wide main column of cards and a narrow side column with the calendar and
// payroll.
//
// Every card shows real data from the server: the profile, leave balance and
// attendance have their own requests, and the performance, hours, payroll,
// documents and notes come from one overview request.
//
// The same page is also "My Profile" of an employee (isMyProfile). Then it
// reads the employee called "me" (the server knows who is logged in), the title
// changes, the organization-only parts (internal notes) are hidden, and the
// employee gets a button to edit their own personal details.
export function EmployeeDetailPage(props: { isMyProfile?: boolean }) {
  const isMyProfile = props.isMyProfile === true;

  // The id sits in the url, for example /organization/employees/6650f1...
  const params = useParams();
  const employeeId = isMyProfile ? "me" : params.id || "";

  const [isEditOpen, setIsEditOpen] = useState(false);

  // Only the organization admin sees the loans section.
  const { user: loggedInUser } = useAuth();
  const isOrganizationAdmin = loggedInUser?.role === "organization";

  const now = new Date();
  const year = now.getFullYear();

  // The month shown by the attendance calendar. 1 is January.
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [attendanceYear, setAttendanceYear] = useState(now.getFullYear());

  const employeeQuery = useEmployee(employeeId);
  const overviewQuery = useEmployeeOverview(employeeId);
  const overview = overviewQuery.data;
  const balanceQuery = useEmployeeLeaveBalance({ id: employeeId, year: year });
  const attendanceQuery = useEmployeeAttendance({
    id: employeeId,
    year: attendanceYear,
    month: month,
  });

  const attendanceDays = attendanceQuery.data || [];

  // Going back from January must land on December of the year before, and
  // going forward from December on January of the year after.
  function goToPreviousMonth() {
    if (month === 1) {
      setMonth(12);
      setAttendanceYear(attendanceYear - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function goToNextMonth() {
    if (month === 12) {
      setMonth(1);
      setAttendanceYear(attendanceYear + 1);
    } else {
      setMonth(month + 1);
    }
  }

  // We cannot see a month that has not happened yet.
  const isThisMonth =
    attendanceYear === now.getFullYear() && month === now.getMonth() + 1;

  // While the employee itself is loading we show the big spinner.
  if (employeeQuery.isLoading) {
    return <FullPageLoader />;
  }

  // The id was wrong, or the employee belongs to another organization.
  if (!employeeQuery.data) {
    return (
      <div>
        <PageTop isMyProfile={isMyProfile} />
        <Card className="mt-6 items-center gap-2 border-dashed py-16 text-center">
          <p className="font-medium">Employee not found</p>
          <p className="text-sm text-muted-foreground">
            This employee does not exist, or was removed.
          </p>
        </Card>
      </div>
    );
  }

  const employee = employeeQuery.data;

  // A short staff code built from the id, so the profile has one like the
  // snapshot. The real id is long, so we take its last four letters.
  const employeeCode = "EMP-" + employee._id.slice(-4).toUpperCase();

  const genderText = employee.gender
    ? employee.gender.charAt(0).toUpperCase() + employee.gender.slice(1)
    : "";

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <PageTop name={employee.name} isMyProfile={isMyProfile} />
        {isMyProfile ? (
          <Button onClick={() => setIsEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit profile
          </Button>
        ) : null}
      </div>

      {isMyProfile ? (
        <MyProfileFormDialog
          isOpen={isEditOpen}
          employee={employee}
          onClose={() => setIsEditOpen(false)}
        />
      ) : null}

      <div className="mt-5 flex flex-col gap-6">
        {/* --- HEADER: who the employee is, across the full width. --- */}
        <Card className="gap-0 p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            <div className="flex items-center gap-5">
              <SquareAvatar name={employee.name} photo={employee.photo} />

              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold leading-tight">
                  {employee.name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {employee.designation || "—"}
                  {employee.department?.name
                    ? " · " + employee.department.name
                    : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="secondary">{employeeCode}</Badge>
                  <Badge
                    variant={
                      employee.status === "active" ? "default" : "secondary"
                    }
                  >
                    {employee.status}
                  </Badge>
                </div>
              </div>
            </div>

            {/* The main employment facts, in a soft box on the right. */}
            <div className="grid flex-1 grid-cols-1 gap-x-6 gap-y-4 rounded-xl bg-muted/40 p-4 sm:grid-cols-2 lg:ml-4 xl:grid-cols-4">
              <HeaderFact
                label="Employment Type"
                value={EMPLOYMENT_TYPE_LABEL[employee.employmentType]}
              />
              <HeaderFact label="Department" value={employee.department?.name} />
              <HeaderFact label="Role" value={employee.role?.name} />
              <HeaderFact
                label="Join Date"
                value={formatDay(employee.joiningDate)}
              />
            </div>
          </div>

          {/* An employee who has left keeps a small red note. */}
          {employee.exitDate ? (
            <div className="mt-5 flex w-full items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <LogOut className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <div>
                <p className="font-medium text-destructive">
                  Left on {formatDay(employee.exitDate)}
                </p>
                {employee.exitReason ? (
                  <p className="text-xs text-muted-foreground">
                    {employee.exitReason}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </Card>

        {/* --- BODY: a wide main column and a narrow side column. On a small
            screen the two simply stack. min-w-0 lets the cards shrink instead
            of pushing the page wider. --- */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          {/* MAIN COLUMN */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
            {/* The personal info card: a two-column grid of icon fields. */}
            <Card className="gap-0 p-6">
              <p className="mb-5 font-semibold">Personal info</p>
              <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                <IconRow icon={User} label="Gender" value={genderText} />
                <IconRow
                  icon={Cake}
                  label="Date of Birth"
                  value={formatDay(employee.dateOfBirth)}
                />
                <IconRow
                  icon={Mail}
                  label="Email Address"
                  value={employee.email}
                />
                <IconRow icon={Phone} label="Phone" value={employee.phone} />
                <IconRow
                  icon={GraduationCap}
                  label="Qualification"
                  value={employee.qualification}
                />
                <IconRow
                  icon={MapPin}
                  label="Address"
                  value={employee.address}
                />
              </div>
            </Card>

            <EmployeeLeaveDonuts
              data={balanceQuery.data || []}
              isLoading={balanceQuery.isLoading}
            />

            {overview ? (
              <>
                <EmployeePerformanceCard performance={overview.performance} />

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <EmployeeHoursCard hours={overview.hours} />
                  <EmployeeDocumentsCard
                    employeeId={employeeId}
                    documents={overview.documents}
                    canEdit={overview.canEdit}
                  />
                </div>

                {/* How many days this employee came late, and at what time. */}
                <LateArrivalsCard
                  title="Late arrivals"
                  description={
                    "Check in at 09:30 or after, in " + overview.lateness.year
                  }
                  summary={
                    overview.lateness.lateThisMonth +
                    " this month · " +
                    overview.lateness.lateThisYear +
                    " this year"
                  }
                  emptyText="No late check in this year."
                  entries={overview.lateness.days.map((day) => ({
                    key: day.date,
                    title: formatDay(day.date),
                    checkIn: day.checkIn,
                    minutesLate: day.minutesLate,
                  }))}
                />

                {/* The internal notes are written by the organization about
                    the employee, so the employee does not see them. */}
                {!isMyProfile ? (
                  <EmployeeNotesCard
                    employeeId={employeeId}
                    notes={overview.notes}
                    canEdit={overview.canEdit}
                  />
                ) : null}
              </>
            ) : (
              <OverviewPlaceholder isLoading={overviewQuery.isLoading} />
            )}
          </div>

          {/* SIDE COLUMN: the calendar and the payroll. It stays in view on a
              wide screen while the long main column scrolls. */}
          <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-4 lg:col-span-1">
            <EmployeeAttendanceCalendar
              data={attendanceDays}
              year={attendanceYear}
              month={month}
              isLoading={attendanceQuery.isLoading}
              onPrevious={goToPreviousMonth}
              onNext={goToNextMonth}
              canGoNext={!isThisMonth}
            />

            {overview ? (
              <EmployeePayrollCard
                canSeePayroll={overview.canSeePayroll}
                payroll={overview.payroll}
              />
            ) : null}
          </div>
        </div>

        {/* --- LOANS: a full-width section, for the org admin only. --- */}
        {isOrganizationAdmin ? (
          <EmployeeLoansSection employeeId={employeeId} />
        ) : null}

        {/* --- MEDICAL: right below the loans, for the org admin only. --- */}
        {isOrganizationAdmin ? (
          <EmployeeMedicalSection employeeId={employeeId} />
        ) : null}
      </div>
    </div>
  );
}

// Shown in the main column while the overview request is loading, or when
// it failed.
function OverviewPlaceholder(props: { isLoading: boolean }) {
  return (
    <Card className="items-center border-dashed py-16 text-center text-sm text-muted-foreground">
      {props.isLoading ? "Loading..." : "Could not load the employee details."}
    </Card>
  );
}

// The top of the page: the back arrow, the title and a small breadcrumb.
//
// The organization account and an employee with "employees.view" both open
// this page, under a different address, so the two links back to the list are
// built from the account instead of being written by hand.
function PageTop(props: { name?: string; isMyProfile?: boolean }) {
  const { user } = useAuth();
  const employeesPath = getModuleBase(user?.role) + "/employees";

  // "My Profile" is a page of its own, not a page below a list, so it has
  // no back arrow and no breadcrumb.
  if (props.isMyProfile) {
    return (
      <div>
        <h1 className="text-xl font-semibold leading-tight">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Your details. You can edit the personal ones.
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        to={employeesPath}
        className="flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:bg-muted"
        title="Back to employees"
      >
        <ChevronLeft className="h-4 w-4" />
      </Link>

      <div>
        <h1 className="text-xl font-semibold leading-tight">Employee Details</h1>
        <p className="text-sm text-muted-foreground">
          <Link
            to={employeesPath}
            className="transition-colors hover:text-foreground"
          >
            Employees
          </Link>
          {props.name ? " / " + props.name : ""}
        </p>
      </div>
    </div>
  );
}

// The big rounded-square picture at the top of the profile card. It is its
// own little component (not the round Avatar) because the snapshot uses a
// square, and only this page needs it.
function SquareAvatar(props: { name: string; photo: string }) {
  const photoUrl = getPhotoUrl(props.photo);

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={props.name}
        className="h-24 w-24 shrink-0 rounded-2xl border object-cover"
      />
    );
  }

  return (
    <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-semibold text-primary">
      {getInitials(props.name)}
    </span>
  );
}

// One small "label over value" fact in the header box.
function HeaderFact(props: { label: string; value?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className="mt-0.5 truncate text-sm font-medium">{props.value || "-"}</p>
    </div>
  );
}

// One icon row of the personal info card: a small square icon, the label and
// the value under it. An empty value shows a dash so the row keeps its shape.
function IconRow(props: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string;
}) {
  const Icon = props.icon;

  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{props.label}</p>
        <p className="mt-0.5 break-words text-sm font-medium">
          {props.value || "-"}
        </p>
      </div>
    </div>
  );
}

import { useRef, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  FileText,
  Upload,
  Trash2,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatDay } from "@/lib/date";
import {
  getEmployeeDocumentUrl,
  formatFileSize,
  getFileKindLabel,
  shortFileName,
} from "@/lib/attachment";
import {
  useAddEmployeeNote,
  useDeleteEmployeeNote,
  useUploadEmployeeDocument,
  useDeleteEmployeeDocument,
} from "@/hooks/useEmployees";
import type { EmployeeOverview } from "@/types/employee.types";

// Every panel here draws numbers that the server counted from real records:
// tasks, attendance, the salary, and the notes and documents saved on the
// employee. Nothing in this file is demo data.

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "Mon".."Sun", in the same order as the hours the server sends.
const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

// === Performance overview ==================================================

// The score is "tasks completed / tasks that were due", month by month.
export function EmployeePerformanceCard(props: {
  performance: EmployeeOverview["performance"];
}) {
  const performance = props.performance;

  // The chart is drawn in a 300 x 120 box. Months with no task due have no
  // score, so they get no point and the line simply skips over them.
  const width = 300;
  const height = 120;
  const top = 10;
  const bottom = 100;

  const points: { x: number; y: number }[] = [];
  performance.months.forEach((row, index) => {
    if (row.score === null) {
      return;
    }
    const x = (index / 11) * width;
    // 0% sits at the bottom line and 100% at the top line. y grows
    // downwards, so a higher score gets a smaller y.
    const y = bottom - (row.score / 100) * (bottom - top);
    points.push({ x: x, y: y });
  });

  let linePath = "";
  points.forEach((point, index) => {
    linePath = linePath + (index === 0 ? "M" : " L") + point.x + "," + point.y;
  });

  // The same line, closed down to the bottom, so the area can be filled.
  let areaPath = "";
  if (points.length > 1) {
    const last = points[points.length - 1];
    const first = points[0];
    areaPath = linePath + " L" + last.x + "," + height + " L" + first.x + "," + height + " Z";
  }

  // The change against last year, in percent points.
  let change: number | null = null;
  if (performance.overallScore !== null && performance.lastYearScore !== null) {
    change = Math.round((performance.overallScore - performance.lastYearScore) * 100) / 100;
  }

  return (
    <Card className="gap-0 p-6">
      <div>
        <p className="font-semibold">Performance overview</p>
        <p className="text-xs text-muted-foreground">
          Tasks completed out of the tasks due in {performance.year}
        </p>

        <div className="mt-3 flex items-center gap-2">
          <span className="text-3xl font-semibold tabular-nums">
            {performance.overallScore === null ? "—" : performance.overallScore + "%"}
          </span>
          <span className="text-xs text-muted-foreground">
            {performance.completedTasks} of {performance.totalTasks} tasks
          </span>
        </div>

        {change !== null ? (
          <span
            className={cn(
              "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
              change >= 0
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
            )}
          >
            {change >= 0 ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {change > 0 ? "+" : ""}
            {change}% vs last year
          </span>
        ) : null}
      </div>

      {points.length === 0 ? (
        <p className="mt-6 rounded-xl bg-muted/40 py-10 text-center text-sm text-muted-foreground">
          No task was due this year yet.
        </p>
      ) : (
        <div className="mt-6">
          <svg
            viewBox={"0 0 " + width + " " + height}
            className="h-32 w-full overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="perfFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" className="[stop-color:var(--color-primary)]" stopOpacity="0.25" />
                <stop offset="100%" className="[stop-color:var(--color-primary)]" stopOpacity="0" />
              </linearGradient>
            </defs>

            {areaPath ? <path d={areaPath} fill="url(#perfFill)" /> : null}
            {points.length > 1 ? (
              <path
                d={linePath}
                fill="none"
                className="stroke-primary"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}

            {/* One dot per month that has a score. */}
            {points.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r="3.5"
                className="fill-primary"
              />
            ))}
          </svg>

          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
            {MONTH_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

// === Hours logged ==========================================================

// The hours worked on each day of this week, from the attendance sheet.
export function EmployeeHoursCard(props: { hours: EmployeeOverview["hours"] }) {
  const hours = props.hours;

  const dayHours = hours.days.map((day) => day.hours);
  const maxHours = Math.max(...dayHours, 1);
  // The tallest day gets the strong colour, the rest stay soft.
  const tallest = dayHours.indexOf(Math.max(...dayHours));

  // 34.5 hours -> 34h 30m
  const wholeHours = Math.floor(hours.totalHours);
  const minutes = Math.round((hours.totalHours - wholeHours) * 60);

  return (
    <Card className="gap-0 p-6">
      <div className="flex items-start justify-between">
        <p className="font-semibold">Hours logged</p>
        <span className="rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground">
          This week
        </span>
      </div>

      <p className="mt-3 text-2xl font-semibold tabular-nums">
        {wholeHours}
        <span className="text-base font-normal text-muted-foreground">h</span>{" "}
        {minutes}
        <span className="text-base font-normal text-muted-foreground">m</span>
      </p>

      <div className="mt-5 flex h-28 items-end justify-between gap-2">
        {dayHours.map((value, index) => (
          <div
            key={index}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
            title={value + " h"}
          >
            <div
              className={cn(
                "w-full rounded-md transition-all",
                value > 0 && index === tallest ? "bg-primary" : "bg-primary/25"
              )}
              // A day with 0 hours keeps a small sliver so the column shows.
              style={{ height: Math.max(6, (value / maxHours) * 80) + "%" }}
            />
            <span className="text-xs text-muted-foreground">{DAY_LETTERS[index]}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

// === Documents =============================================================

export function EmployeeDocumentsCard(props: {
  employeeId: string;
  documents: EmployeeOverview["documents"];
  canEdit: boolean;
}) {
  const uploadMutation = useUploadEmployeeDocument();
  const deleteMutation = useDeleteEmployeeDocument();
  // The file chooser is a hidden input that the button clicks for us.
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      uploadMutation.mutate({ id: props.employeeId, file: file });
    }
    // Reset, so choosing the same file again still fires the change.
    event.target.value = "";
  }

  function handleDelete(documentId: string, name: string) {
    if (window.confirm('Delete "' + name + '"?')) {
      deleteMutation.mutate({ id: props.employeeId, documentId: documentId });
    }
  }

  return (
    <Card className="gap-0 p-6">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Documents</p>

        {props.canEdit ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx"
              onChange={handleFileChosen}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={uploadMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              {uploadMutation.isPending ? "Uploading..." : "Upload"}
            </Button>
          </>
        ) : null}
      </div>

      {props.documents.length === 0 ? (
        <p className="mt-4 rounded-xl bg-muted/40 py-8 text-center text-sm text-muted-foreground">
          No documents yet.
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {props.documents.map((doc) => (
            <div key={doc._id} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <FileText className="h-5 w-5" />
              </span>
              <a
                href={getEmployeeDocumentUrl(doc.fileName)}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 hover:underline"
              >
                <p className="truncate text-sm font-medium">
                  {shortFileName(doc.originalName)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {getFileKindLabel(doc.mimeType)} · {formatFileSize(doc.size)}
                </p>
              </a>
              {props.canEdit ? (
                <button
                  type="button"
                  title="Delete document"
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => handleDelete(doc._id, doc.originalName)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// === Internal notes ========================================================

export function EmployeeNotesCard(props: {
  employeeId: string;
  notes: EmployeeOverview["notes"];
  canEdit: boolean;
}) {
  const addMutation = useAddEmployeeNote();
  const deleteMutation = useDeleteEmployeeNote();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  function handleSave() {
    if (title.trim() === "") {
      return;
    }
    addMutation.mutate(
      { id: props.employeeId, title: title.trim(), body: body.trim() },
      {
        // Close and clear the form only when the server saved the note.
        onSuccess: () => {
          setTitle("");
          setBody("");
          setIsFormOpen(false);
        },
      }
    );
  }

  function handleDelete(noteId: string, noteTitle: string) {
    if (window.confirm('Delete the note "' + noteTitle + '"?')) {
      deleteMutation.mutate({ id: props.employeeId, noteId: noteId });
    }
  }

  return (
    <Card className="gap-0 p-6">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Internal notes</p>
        {props.canEdit ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFormOpen(!isFormOpen)}
          >
            <Plus className="h-4 w-4" />
            Add note
          </Button>
        ) : null}
      </div>

      {isFormOpen ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border p-4">
          <Input
            placeholder="Title"
            value={title}
            maxLength={100}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Textarea
            placeholder="Write the note..."
            value={body}
            maxLength={1000}
            onChange={(event) => setBody(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsFormOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={title.trim() === "" || addMutation.isPending}
              onClick={handleSave}
            >
              {addMutation.isPending ? "Saving..." : "Save note"}
            </Button>
          </div>
        </div>
      ) : null}

      {props.notes.length === 0 ? (
        <p className="mt-4 rounded-xl bg-muted/40 py-8 text-center text-sm text-muted-foreground">
          No notes yet.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {props.notes.map((note) => (
            <div key={note._id} className="rounded-xl bg-muted/40 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{note.title}</p>
                {props.canEdit ? (
                  <button
                    type="button"
                    title="Delete note"
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:text-destructive"
                    onClick={() => handleDelete(note._id, note.title)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatDay(note.createdAt)}
                {note.createdByName ? " · " + note.createdByName : ""}
              </p>
              {note.body ? (
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                  {note.body}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// === Payroll summary =======================================================

// The monthly salary of this employee, counted by the salary module.
export function EmployeePayrollCard(props: {
  canSeePayroll: boolean;
  payroll: EmployeeOverview["payroll"];
}) {
  const payroll = props.payroll;

  let message = "";
  if (!props.canSeePayroll) {
    message = "You do not have permission to see salaries.";
  } else if (!payroll) {
    message = "No salary has been set for this employee yet.";
  }

  return (
    <Card className="gap-0 p-6">
      <p className="font-semibold">Payroll summary</p>

      {message || !payroll ? (
        <p className="mt-4 rounded-xl bg-muted/40 py-8 text-center text-sm text-muted-foreground">
          {message}
        </p>
      ) : (
        <>
          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Description</span>
            <span>Amount · PKR/month</span>
          </div>

          <div className="mt-3 flex flex-col gap-3 text-sm">
            <MoneyRow label="Basic Salary" amount={payroll.basicSalary} strong />

            <GroupLabel text="Allowances" />
            <MoneyRow label="House Rent" amount={payroll.houseRent} indent />
            <MoneyRow label="Utilities" amount={payroll.utilities} indent />

            <MoneyRow label="Gross Salary" amount={payroll.grossSalary} strong />

            <GroupLabel text="Deductions" />
            <MoneyRow label="Loan" amount={payroll.deductions.loan} indent negative />
            <MoneyRow label="Meal" amount={payroll.deductions.meal} indent negative />
            <MoneyRow label="Leave" amount={payroll.deductions.leave} indent negative />
            <MoneyRow label="Tax" amount={payroll.deductions.tax} indent negative />
          </div>

          <div className="mt-4 flex items-center justify-between border-t pt-4">
            <span className="font-medium">Net Salary</span>
            <span className="inline-flex items-center gap-1 text-lg font-semibold tabular-nums">
              <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {payroll.netSalary.toLocaleString()}
            </span>
          </div>
        </>
      )}
    </Card>
  );
}

function GroupLabel(props: { text: string }) {
  return (
    <p className="pt-1 text-xs font-medium text-muted-foreground">{props.text}</p>
  );
}

// One "label ....... amount" line of the payroll list.
function MoneyRow(props: {
  label: string;
  amount: number;
  strong?: boolean;
  indent?: boolean;
  negative?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn(props.indent && "pl-3", "text-muted-foreground")}>
        {props.label}
      </span>
      <span
        className={cn(
          "tabular-nums",
          props.strong ? "font-semibold" : "font-medium"
        )}
      >
        {props.negative && props.amount > 0 ? "- " : ""}
        {props.amount.toLocaleString()}
      </span>
    </div>
  );
}

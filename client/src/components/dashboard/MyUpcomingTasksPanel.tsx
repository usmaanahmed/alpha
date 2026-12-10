import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MeetingAttendanceDonut } from "@/components/meetings/MeetingAttendanceDonut";
import type { DonutSlice } from "@/components/meetings/MeetingAttendanceDonut";
import { TaskDetailDialog } from "@/components/tasks/TaskDetailDialog";
import { TaskPriorityFlag } from "@/components/tasks/TaskPriorityFlag";
import { TaskTypeBadge } from "@/components/tasks/TaskTypeBadge";
import { TASK_STATUS_COLORS } from "./taskStatusColors";
import { toneClasses } from "./tileTones";
import { cn } from "@/lib/utils";
import { formatDate, getStatusLabel, isTaskLate, isTaskOpen } from "@/types/task.types";
import type { Task } from "@/types/task.types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Colour for tasks that have no type.
const NO_TYPE_COLOR = "#94a3b8";

// A day written as "2026-07-30". The server saves task dates in this same
// shape (the first 10 letters of the date), so two days can be compared as
// plain text and no time zone can move a task to the wrong day.
function makeDayText(year: number, month: number, day: number): string {
  const monthText = String(month + 1).padStart(2, "0");
  const dayText = String(day).padStart(2, "0");
  return year + "-" + monthText + "-" + dayText;
}

// Does this task belong to the given day?
// A task with a start and a due date covers every day between them.
// A task with only one of the two belongs to that one day.
// A task with no date at all belongs to no day.
function taskIsOnDay(task: Task, dayText: string): boolean {
  const start = task.startDate ? task.startDate.slice(0, 10) : "";
  const due = task.dueDate ? task.dueDate.slice(0, 10) : "";

  if (start === "" && due === "") {
    return false;
  }
  if (start === "") {
    return due === dayText;
  }
  if (due === "") {
    return start === dayText;
  }
  return start <= dayText && dayText <= due;
}

// The "Upcoming tasks" panel of the employee dashboard.
//
// It takes my own tasks and shows, in one place:
// - a calendar: pick a day and everything in the panel narrows to that day,
// - a donut of the tasks by type,
// - a donut of the tasks by status (the same statuses as the kanban board),
// - the list of tasks that are still open, the nearest due date first.
export function MyUpcomingTasksPanel(props: { tasks: Task[]; isLoading: boolean }) {
  const today = new Date();
  const todayText = makeDayText(today.getFullYear(), today.getMonth(), today.getDate());

  // The month on the calendar (the day is always 1).
  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );

  // The picked day, or "" when no day is picked.
  const [selectedDay, setSelectedDay] = useState("");

  // The task opened in the detail dialog.
  const [taskToView, setTaskToView] = useState<Task | null>(null);

  // --- The tasks the whole panel talks about ---
  let scopeTasks = props.tasks;
  if (selectedDay !== "") {
    scopeTasks = props.tasks.filter((task) => taskIsOnDay(task, selectedDay));
  }

  // --- Donut 1: by type ---
  const typeSlices: DonutSlice[] = [];
  scopeTasks.forEach((task) => {
    const key = task.taskType ? task.taskType._id : "none";
    const name = task.taskType ? task.taskType.name : "No type";
    const color = task.taskType ? task.taskType.color : NO_TYPE_COLOR;

    const slice = typeSlices.find((item) => item.key === key);
    if (slice) {
      slice.value += 1;
    } else {
      typeSlices.push({ key: key, name: name, value: 1, color: color });
    }
  });
  typeSlices.sort((a, b) => b.value - a.value);

  // --- Donut 2: by status, one slice for every status of the kanban ---
  const statusSlices: DonutSlice[] = TASK_STATUS_COLORS.map((item) => {
    const count = scopeTasks.filter((task) => task.status === item.status).length;
    return { key: item.status, name: item.label, value: count, color: item.color };
  });

  // --- The list: open tasks, nearest due date first, no date last ---
  const openTasks = scopeTasks.filter((task) => isTaskOpen(task));
  openTasks.sort((a, b) => {
    const dueA = a.dueDate ? a.dueDate.slice(0, 10) : "9999-12-31";
    const dueB = b.dueDate ? b.dueDate.slice(0, 10) : "9999-12-31";
    return dueA.localeCompare(dueB);
  });

  // --- The calendar ---
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  // Monday is the first column, so Sunday (0) becomes 6.
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(day);
  }

  function changeMonth(step: number) {
    setViewDate(new Date(year, month + step, 1));
  }

  function goToToday() {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDay(todayText);
  }

  // Clicking the picked day again lets it go.
  function pickDay(dayText: string) {
    if (selectedDay === dayText) {
      setSelectedDay("");
    } else {
      setSelectedDay(dayText);
    }
  }

  let scopeText = "All my tasks";
  if (selectedDay !== "") {
    scopeText = formatDate(selectedDay);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/5">
      {/* --- Header --- */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className={cn("rounded-xl p-2", toneClasses.indigo)}>
            <ClipboardCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-semibold leading-tight">Upcoming tasks</h2>
            <p className="text-xs text-muted-foreground">
              {scopeText} · {scopeTasks.length}
              {scopeTasks.length === 1 ? " task" : " tasks"} · {openTasks.length} open
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedDay !== "" ? (
            <button
              type="button"
              onClick={() => setSelectedDay("")}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/15"
            >
              {formatDate(selectedDay)}
              <X className="h-3 w-3" />
            </button>
          ) : null}

          <Button asChild variant="outline" size="sm">
            <Link to="/employee/my-tasks">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* --- Body --- */}
      {props.isLoading ? (
        <div className="grid gap-4 p-4 lg:grid-cols-5">
          <div className="h-80 animate-pulse rounded-2xl bg-muted/60 lg:col-span-2" />
          <div className="h-80 animate-pulse rounded-2xl bg-muted/40 lg:col-span-3" />
        </div>
      ) : (
        <div className="grid lg:grid-cols-5">
          {/* Left: the calendar. */}
          <div className="p-4 lg:col-span-2">
            <div className="rounded-2xl border border-border/70 p-3">
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  {MONTH_NAMES[month]} {year}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={goToToday}>
                    Today
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => changeMonth(-1)}
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((name) => (
                  <span
                    key={name}
                    className="pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    {name}
                  </span>
                ))}

                {cells.map((day, index) => {
                  if (day === null) {
                    return <span key={"empty-" + index} />;
                  }

                  const dayText = makeDayText(year, month, day);
                  const dayTasks = props.tasks.filter((task) => taskIsOnDay(task, dayText));
                  const hasOpenTask = dayTasks.some((task) => isTaskOpen(task));
                  const isSelected = selectedDay === dayText;
                  const isToday = todayText === dayText;

                  return (
                    <button
                      key={dayText}
                      type="button"
                      onClick={() => pickDay(dayText)}
                      aria-pressed={isSelected}
                      title={dayTasks.length + (dayTasks.length === 1 ? " task" : " tasks")}
                      className={cn(
                        "relative flex h-10 flex-col items-center justify-center rounded-lg text-sm tabular-nums transition-colors",
                        isSelected
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "hover:bg-muted",
                        isToday && !isSelected ? "border border-primary/40 font-semibold text-primary" : ""
                      )}
                    >
                      {day}
                      {/* The dot under the number: a task lives on this day.
                          Amber means something there is still open. */}
                      {dayTasks.length > 0 ? (
                        <span
                          className={cn(
                            "absolute bottom-1 h-1 w-1 rounded-full",
                            isSelected
                              ? "bg-primary-foreground"
                              : hasOpenTask
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          )}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center gap-4 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Has open tasks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  All finished
                </span>
              </div>
            </div>
          </div>

          {/* Right: the donuts and the list. */}
          <div className="flex min-w-0 flex-col gap-4 border-t border-border/60 p-4 lg:col-span-3 lg:border-t-0 lg:border-l">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <MeetingAttendanceDonut
                  title="By type"
                  slices={typeSlices}
                  centerLabel="tasks"
                />
                <Legend slices={typeSlices} emptyText="No task in this view." />
              </div>

              <div className="flex flex-col gap-3">
                <MeetingAttendanceDonut
                  title="By status"
                  slices={statusSlices}
                  centerLabel="tasks"
                />
                <Legend slices={statusSlices} emptyText="" />
              </div>
            </div>

            <div className="border-t border-border/60 pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Still open
              </p>

              {openTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                  {selectedDay !== ""
                    ? "No open task on this day."
                    : "Nothing is waiting for you."}
                </p>
              ) : (
                // A long list scrolls inside the panel.
                <ul className="-mx-1 flex max-h-72 flex-col gap-1 overflow-y-auto px-1">
                  {openTasks.map((task) => (
                    <li key={task._id}>
                      <TaskRow task={task} onView={setTaskToView} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <TaskDetailDialog task={taskToView} onClose={() => setTaskToView(null)} />
    </section>
  );
}

// The words under a donut: a coloured dot, the name and the count.
// A slice with 0 is written in grey, so every status stays in view.
function Legend(props: { slices: DonutSlice[]; emptyText: string }) {
  if (props.slices.length === 0) {
    return (
      <p className="text-center text-xs text-muted-foreground">{props.emptyText}</p>
    );
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {props.slices.map((slice) => (
        <li
          key={slice.key}
          className={cn(
            "flex items-center gap-2 text-xs",
            slice.value === 0 ? "text-muted-foreground/60" : ""
          )}
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: slice.color }}
          />
          <span className="min-w-0 flex-1 truncate">{slice.name}</span>
          <span className="font-semibold tabular-nums">{slice.value}</span>
        </li>
      ))}
    </ul>
  );
}

// One open task in the list.
function TaskRow(props: { task: Task; onView: (task: Task) => void }) {
  const task = props.task;
  const isLate = isTaskLate(task);

  return (
    <button
      type="button"
      onClick={() => props.onView(task)}
      className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-2.5 py-2.5 text-left transition-colors hover:border-border/70 hover:bg-muted/40"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium group-hover:text-primary">
          {task.title}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className={isLate ? "font-medium text-red-600 dark:text-red-400" : ""}>
            {task.dueDate ? "Due " + formatDate(task.dueDate) : "No due date"}
            {isLate ? " · Late" : ""}
          </span>
          <span>{getStatusLabel(task.status)}</span>
          <TaskTypeBadge taskType={task.taskType} />
        </span>
      </span>

      <span className="hidden shrink-0 sm:block">
        <TaskPriorityFlag priority={task.priority} />
      </span>
    </button>
  );
}

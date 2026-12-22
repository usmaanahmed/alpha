import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Scene 1 of the login onboarding: a tiny task board.
//
// The other cards stand still. One highlighted card walks from "To do" to
// "In progress" to "Done", and when it lands a small notification pops up,
// the same way the real app tells people that a task was finished.
//
// Everything here is demo data, only for the picture.

interface DemoTask {
  title: string;
  tag: string;
  initials: string;
}

const COLUMN_NAMES = ["To do", "In progress", "Done"];

// The cards that never move, one list per column.
const RESTING_TASKS: DemoTask[][] = [
  [
    { title: "Prepare Q1 budget", tag: "Finance", initials: "SM" },
    { title: "Shortlist candidates", tag: "HR", initials: "AK" },
  ],
  [{ title: "Client onboarding call", tag: "Sales", initials: "BA" }],
  [{ title: "Update leave policy", tag: "HR", initials: "ZA" }],
];

// The card that travels across the board.
const MOVING_TASK: DemoTask = {
  title: "Open Lahore branch",
  tag: "Operations",
  initials: "UA",
};

// How full the small progress line on the moving card is, per column.
const PROGRESS_PER_COLUMN = ["12%", "64%", "100%"];

// How long the card waits in one column before moving to the next.
const STEP_TIME_MS = 300;

export function TasksScene() {
  // 0 = To do, 1 = In progress, 2 = Done.
  const [movingColumn, setMovingColumn] = useState(0);

  // Every STEP_TIME_MS move the card one column to the right, and stop
  // once it is in "Done".
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMovingColumn((current) => {
        if (current < 2) {
          return current + 1;
        }
        return current;
      });
    }, STEP_TIME_MS);

    return () => window.clearInterval(timer);
  }, []);

  const isDone = movingColumn === 2;

  return (
    <div className="relative flex h-full flex-col">
      <div className="grid flex-1 grid-cols-3 gap-2.5">
        {COLUMN_NAMES.map((columnName, columnIndex) => {
          const restingTasks = RESTING_TASKS[columnIndex];
          const hasMovingTask = movingColumn === columnIndex;

          let taskCount = restingTasks.length;
          if (hasMovingTask) {
            taskCount = taskCount + 1;
          }

          return (
            <div
              key={columnName}
              className="flex min-w-0 flex-col gap-2 rounded-xl bg-white/3 p-2"
            >
              <div className="flex items-center justify-between px-1 pt-0.5">
                <span className="truncate text-[11px] font-medium text-white/60">
                  {columnName}
                </span>
                <span className="text-[10px] text-white/35 tabular-nums">
                  {taskCount}
                </span>
              </div>

              {/* The moving card is always drawn first in its column.
                  "layoutId" tells framer-motion that the card in the new
                  column is the same card as before, so it glides across
                  instead of disappearing in one column and appearing in
                  the other. */}
              {hasMovingTask ? (
                <motion.div
                  layoutId="login-moving-task"
                  transition={{ type: "spring", stiffness: 520, damping: 34 }}
                  className="relative rounded-lg border border-sidebar-primary/45 bg-sidebar-primary/12 p-2.5 shadow-lg shadow-black/25"
                >
                  <TaskCardBody task={MOVING_TASK} isDone={isDone} />

                  <div className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className={cn(
                        "h-full rounded-full",
                        isDone ? "bg-emerald-400" : "bg-sidebar-primary"
                      )}
                      initial={false}
                      animate={{ width: PROGRESS_PER_COLUMN[movingColumn] }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    />
                  </div>
                </motion.div>
              ) : null}

              {restingTasks.map((task) => (
                <div
                  key={task.title}
                  className="rounded-lg border border-white/7 bg-white/4 p-2.5"
                >
                  <TaskCardBody task={task} isDone={columnIndex === 2} />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* The notification that shows up once the card reaches "Done". */}
      <AnimatePresence>
        {isDone ? (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.05, duration: 0.18, ease: "easeOut" }}
            className="absolute right-2 bottom-2 left-2 flex items-center gap-3 rounded-xl border border-white/10 bg-[oklch(0.27_0.03_268)] px-3 py-2.5 shadow-2xl shadow-black/40"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary/20 text-sidebar-primary">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <p className="min-w-0 flex-1 truncate text-[11px] text-white/70">
              <span className="font-medium text-white">Usman Ali</span> completed
              “{MOVING_TASK.title}”
            </p>
            <span className="text-[10px] text-white/35">now</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// The inside of one card: the title, the tag and the person's initials.
function TaskCardBody(props: { task: DemoTask; isDone: boolean }) {
  return (
    <>
      <div className="flex items-start gap-1.5">
        {props.isDone ? (
          <span className="mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
        ) : null}
        <p
          className={cn(
            "line-clamp-2 text-[11px] leading-snug font-medium text-white/85",
            props.isDone && "text-white/60"
          )}
        >
          {props.task.title}
        </p>
      </div>

      <div className="mt-2 flex items-center justify-between gap-1">
        <span className="truncate rounded bg-white/7 px-1.5 py-0.5 text-[9px] font-medium text-white/50">
          {props.task.tag}
        </span>
        <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[8px] font-semibold text-white/75">
          {props.task.initials}
        </span>
      </div>
    </>
  );
}

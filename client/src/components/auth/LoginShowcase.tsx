import { useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Building2, CalendarCheck2, ReceiptText, SquareKanban } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { TasksScene } from "@/components/auth/TasksScene";
import { AttendanceScene } from "@/components/auth/AttendanceScene";
import { PayrollScene } from "@/components/auth/PayrollScene";

// The left half of the login page: a short animated tour of the three main
// parts of the system (tasks, attendance, payroll).
//
// How it works:
// - One step is shown at a time: a small animated "app window" on top and
//   a title with a sentence under it.
// - The thin line above the active step name fills up in SLIDE_TIME_MS.
//   When the line is full, the next step is shown, and after the last one
//   it starts again from the first.
// - Pointing at the panel with the mouse pauses the line, so people can
//   read in peace. Clicking a step name jumps straight to it.

interface ShowcaseSlide {
  label: string;
  windowTitle: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

const SLIDES: ShowcaseSlide[] = [
  {
    label: "Tasks & teams",
    windowTitle: "Task board",
    icon: SquareKanban,
    title: "Every task, from assigned to done.",
    description:
      "Hand work to a person or a whole team, follow it on a live board, and keep the comments and files in one place.",
  },
  {
    label: "Attendance & leave",
    windowTitle: "Attendance",
    icon: CalendarCheck2,
    title: "See who is in, as they check in.",
    description:
      "Check-ins, late marks and leave requests update in real time, so today's attendance is always the true picture.",
  },
  {
    label: "Payroll",
    windowTitle: "Payslip",
    icon: ReceiptText,
    title: "Payslips that add themselves up.",
    description:
      "Salaries, allowances, deductions and late days come together in one monthly payslip, from draft to paid.",
  },
];

// How long one step stays on screen.
const SLIDE_TIME_MS = 1400;

// Picks the animated picture that belongs to a step.
function renderScene(slideIndex: number): ReactNode {
  if (slideIndex === 0) {
    return <TasksScene />;
  }
  if (slideIndex === 1) {
    return <AttendanceScene />;
  }
  return <PayrollScene />;
}

export function LoginShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const activeSlide = SLIDES[activeIndex];
  const ActiveIcon = activeSlide.icon;

  // Called when the progress line of the active step is full.
  function showNextSlide() {
    if (activeIndex === SLIDES.length - 1) {
      setActiveIndex(0);
    } else {
      setActiveIndex(activeIndex + 1);
    }
  }

  // Two digits for the step counter: 1 -> "01".
  function formatStepNumber(slideIndex: number): string {
    return String(slideIndex + 1).padStart(2, "0");
  }

  return (
    // reducedMotion="user": people who turned on "reduce motion" in their
    // system settings get simple fades instead of moving and sliding parts.
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Product tour"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        // In dark mode the panel is almost as dark as the page, so a thin
        // light edge keeps it reading as its own surface.
        className="relative isolate flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-sidebar p-8 text-sidebar-foreground 2xl:p-12 dark:bg-[oklch(0.18_0.012_268)] dark:ring-1 dark:ring-white/8"
      >
        {/* Decoration only: the faint dot grid of the sidebar, fading out
            towards the bottom, and one soft light behind the app window. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent_75%)] bg-size-[16px_16px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[18%] left-1/2 -z-10 h-[420px] w-[560px] -translate-x-1/2 rounded-full bg-sidebar-primary/20 blur-[110px]"
        />

        {/* ---------------------------------------------------------- */}
        {/* Brand                                                       */}
        {/* ---------------------------------------------------------- */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-black/30 inset-ring-1 inset-ring-white/15">
            <Building2 className="size-4.5" />
          </div>
          <div>
            <p className="text-sm leading-tight font-semibold tracking-tight">
              Alpha Evolution
            </p>
            <p className="text-xs leading-tight text-sidebar-foreground/50">
              Organization management system
            </p>
          </div>
        </div>

        {/* ---------------------------------------------------------- */}
        {/* The animated app window                                     */}
        {/* ---------------------------------------------------------- */}
        <div className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-[31rem]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, y: 24, scale: 0.97, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -16, scale: 0.98, filter: "blur(4px)" }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/3.5 shadow-2xl shadow-black/40 backdrop-blur-sm"
              >
                {/* The title bar of the little window. */}
                <div className="flex h-11 items-center gap-2.5 border-b border-white/7 px-4">
                  <ActiveIcon className="h-4 w-4 text-sidebar-primary" />
                  <span className="text-xs font-medium text-white/80">
                    {activeSlide.windowTitle}
                  </span>
                  <span className="ml-auto flex items-center gap-1.5 text-[10px] font-medium tracking-wide text-white/40 uppercase">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    Live
                  </span>
                </div>

                <div className="h-[19rem] p-3">{renderScene(activeIndex)}</div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* ---------------------------------------------------------- */}
        {/* Title and sentence of the active step                       */}
        {/* ---------------------------------------------------------- */}
        <div className="h-40 max-w-[34rem]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <p className="text-xs font-medium text-sidebar-primary tabular-nums">
                {formatStepNumber(activeIndex)} / {formatStepNumber(SLIDES.length - 1)}
                <span className="mx-2 text-white/25">—</span>
                <span className="text-white/60">{activeSlide.label}</span>
              </p>
              <h2 className="mt-3 text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.02em] text-balance text-white xl:text-[2rem]">
                {activeSlide.title}
              </h2>
              <p className="mt-3 max-w-[30rem] text-[0.95rem] leading-relaxed text-pretty text-white/55">
                {activeSlide.description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ---------------------------------------------------------- */}
        {/* Step names with their progress lines                        */}
        {/* ---------------------------------------------------------- */}
        <div
          className="mt-6 grid grid-cols-3 gap-4"
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
        >
          {SLIDES.map((slide, slideIndex) => {
            const isActive = slideIndex === activeIndex;
            const isPast = slideIndex < activeIndex;

            return (
              <button
                key={slide.label}
                type="button"
                onClick={() => setActiveIndex(slideIndex)}
                aria-current={isActive ? "step" : undefined}
                className="group flex flex-col gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                <span className="relative h-[2px] w-full overflow-hidden rounded-full bg-white/10">
                  {isActive ? (
                    // The line fills with a CSS animation (see
                    // "onboarding-progress" in index.css). CSS can pause
                    // and resume it by itself, and the browser tells us
                    // through onAnimationEnd when the line is full.
                    <span
                      key={"progress-" + activeIndex}
                      onAnimationEnd={showNextSlide}
                      className="absolute inset-0 origin-left rounded-full bg-sidebar-primary"
                      style={{
                        animationName: "onboarding-progress",
                        animationDuration: SLIDE_TIME_MS + "ms",
                        animationTimingFunction: "linear",
                        animationFillMode: "forwards",
                        animationPlayState: isPaused ? "paused" : "running",
                      }}
                    />
                  ) : null}
                  {isPast ? (
                    <span className="absolute inset-0 rounded-full bg-white/30" />
                  ) : null}
                </span>

                <span
                  className={cn(
                    "text-xs font-medium transition-colors",
                    isActive
                      ? "text-white"
                      : "text-white/40 group-hover:text-white/70"
                  )}
                >
                  <span className="mr-1.5 text-white/30 tabular-nums">
                    {formatStepNumber(slideIndex)}
                  </span>
                  {slide.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </MotionConfig>
  );
}

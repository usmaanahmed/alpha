import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Scene 2 of the login onboarding: today's attendance, live.
//
// People check in one by one. Each new check-in slides in at the top of
// the list, and the ring on the left fills up a little more, the same way
// the real attendance page updates without a refresh.
//
// Everything here is demo data, only for the picture.

type CheckInStatus = "on_time" | "late";

interface DemoCheckIn {
  name: string;
  initials: string;
  department: string;
  time: string;
  status: CheckInStatus;
}

// The check-ins, in the order they arrive.
const CHECK_INS: DemoCheckIn[] = [
  { name: "Ayesha Khan", initials: "AK", department: "Design", time: "08:52", status: "on_time" },
  { name: "Bilal Ahmed", initials: "BA", department: "Sales", time: "09:06", status: "on_time" },
  { name: "Zainab Ali", initials: "ZA", department: "HR", time: "09:18", status: "on_time" },
  { name: "Hamza Raza", initials: "HR", department: "Engineering", time: "09:41", status: "late" },
];

// The numbers before the first demo check-in arrives.
const TOTAL_EMPLOYEES = 48;
const ON_TIME_BEFORE = 33;
const LATE_BEFORE = 5;
const ON_LEAVE = 4;

// Time between two check-ins.
const ARRIVAL_TIME_MS = 200;

// The ring is an SVG circle. Its radius and thickness are written here so
// the numbers in the markup below are easy to follow.
const RING_SIZE = 112;
const RING_RADIUS = 46;
const RING_STROKE = 9;

export function AttendanceScene() {
  // How many of the demo check-ins have arrived so far.
  const [arrivedCount, setArrivedCount] = useState(0);

  // Add one check-in every ARRIVAL_TIME_MS until all of them are in.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setArrivedCount((current) => {
        if (current < CHECK_INS.length) {
          return current + 1;
        }
        return current;
      });
    }, ARRIVAL_TIME_MS);

    return () => window.clearInterval(timer);
  }, []);

  // Count the people who are in so far.
  let onTimeCount = ON_TIME_BEFORE;
  let lateCount = LATE_BEFORE;
  for (let index = 0; index < arrivedCount; index++) {
    if (CHECK_INS[index].status === "late") {
      lateCount = lateCount + 1;
    } else {
      onTimeCount = onTimeCount + 1;
    }
  }
  const presentCount = onTimeCount + lateCount;

  // The newest check-in is shown at the top of the list.
  const visibleCheckIns = CHECK_INS.slice(0, arrivedCount).reverse();

  const todayLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  return (
    <div className="grid h-full grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3">
      {/* ------------------------------------------------------------ */}
      {/* Left: the "present" ring and its three numbers               */}
      {/* ------------------------------------------------------------ */}
      <div className="flex flex-col items-center justify-between rounded-xl bg-white/3 px-3 py-3.5">
        <p className="self-start text-[11px] font-medium text-white/50">
          {todayLabel}
        </p>

        <div className="relative" style={{ width: RING_SIZE, height: RING_SIZE }}>
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={"0 0 " + RING_SIZE + " " + RING_SIZE}
            className="-rotate-90"
          >
            {/* The grey track of the ring. */}
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              className="stroke-white/8"
            />
            {/* The coloured part. "pathLength" goes from 0 (empty) to 1
                (full circle), so present / total fills the right amount. */}
            <motion.circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              className="stroke-sidebar-primary"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: presentCount / TOTAL_EMPLOYEES }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {/* A new key on every change makes the number slide in again. */}
            <motion.span
              key={presentCount}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="text-2xl leading-none font-semibold text-white tabular-nums"
            >
              {presentCount}
            </motion.span>
            <span className="mt-1 text-[10px] text-white/45">
              of {TOTAL_EMPLOYEES} in
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-1.5">
          <LegendRow label="On time" value={onTimeCount} dotClass="bg-emerald-400" />
          <LegendRow label="Late" value={lateCount} dotClass="bg-amber-400" />
          <LegendRow label="On leave" value={ON_LEAVE} dotClass="bg-sky-400" />
        </div>
      </div>

      {/* ------------------------------------------------------------ */}
      {/* Right: the live list of check-ins                             */}
      {/* ------------------------------------------------------------ */}
      <div className="flex min-w-0 flex-col rounded-xl bg-white/3 p-2.5">
        <div className="flex items-center justify-between px-1 pb-2">
          <span className="text-[11px] font-medium text-white/60">Check-ins</span>
          <span className="text-[10px] text-white/35">Late after 09:30</span>
        </div>

        <ul className="flex flex-col gap-1.5">
          <AnimatePresence initial={false}>
            {visibleCheckIns.map((checkIn) => (
              // "layout" lets the older rows glide down smoothly when a
              // new row is added above them.
              <motion.li
                key={checkIn.name}
                layout
                initial={{ opacity: 0, y: -10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 600, damping: 38 }}
                className="flex items-center gap-2.5 rounded-lg border border-white/7 bg-white/4 px-2.5 py-2"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-semibold text-white/80">
                  {checkIn.initials}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-white/90">
                    {checkIn.name}
                  </p>
                  <p className="truncate text-[10px] text-white/40">
                    {checkIn.department} · {checkIn.time}
                  </p>
                </div>

                <StatusPill status={checkIn.status} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}

// One line under the ring: a coloured dot, a label and a number.
function LegendRow(props: { label: string; value: number; dotClass: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className={cn("h-1.5 w-1.5 rounded-full", props.dotClass)} />
      <span className="flex-1 text-white/55">{props.label}</span>
      <span className="font-medium text-white/85 tabular-nums">{props.value}</span>
    </div>
  );
}

// The small "On time" / "Late" label at the end of a check-in row.
function StatusPill(props: { status: CheckInStatus }) {
  if (props.status === "late") {
    return (
      <span className="shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-medium text-amber-300">
        Late
      </span>
    );
  }

  return (
    <span className="shrink-0 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-medium text-emerald-300">
      On time
    </span>
  );
}

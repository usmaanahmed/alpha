import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Scene 3 of the login onboarding: one monthly payslip.
//
// The lines of the payslip appear one after another, the net pay counts up
// to its final amount, and then the status changes from "Draft" to "Paid".
// The numbers follow the real payroll rules of the app: allowances are a
// percentage of the basic salary, and 3 late check-ins cost 1 day of pay.
//
// Everything here is demo data, only for the picture.

interface PayslipLine {
  label: string;
  note: string;
  amount: number;
  // "add" lines are earnings, "subtract" lines are deductions.
  kind: "add" | "subtract";
}

const BASIC_SALARY = 120000;

const PAYSLIP_LINES: PayslipLine[] = [
  {
    label: "Allowances",
    note: "House rent, utilities, medical",
    amount: 78000,
    kind: "add",
  },
  {
    label: "Late days",
    note: "3 late check-ins = 1 day",
    amount: 6387,
    kind: "subtract",
  },
];

// Basic + allowances - late days.
const NET_PAY = 191613;

// When each part of the payslip shows up, in seconds after the scene starts.
const FIRST_LINE_DELAY = 0.05;
const LINE_GAP = 0.08;
const COUNT_UP_DELAY = 0.3;
const COUNT_UP_DURATION = 0.5;

// 191613 -> "191,613"
function formatAmount(amount: number): string {
  return amount.toLocaleString("en-US");
}

export function PayrollScene() {
  const shouldReduceMotion = useReducedMotion();
  const [shownNetPay, setShownNetPay] = useState(0);
  const [isPaid, setIsPaid] = useState(false);

  // Count the net pay up from 0 to NET_PAY. framer-motion's animate()
  // gives us every in-between value, and we round it for the screen.
  // When the count is finished the payslip becomes "Paid".
  useEffect(() => {
    let duration = COUNT_UP_DURATION;
    let delay = COUNT_UP_DELAY;
    if (shouldReduceMotion) {
      duration = 0;
      delay = 0.2;
    }

    const counter = animate(0, NET_PAY, {
      duration: duration,
      delay: delay,
      ease: "easeOut",
      onUpdate: (value) => setShownNetPay(Math.round(value)),
      onComplete: () => setIsPaid(true),
    });

    // Stop counting if the scene is closed half way.
    return () => counter.stop();
  }, [shouldReduceMotion]);

  return (
    <div className="flex h-full flex-col rounded-xl bg-white/3 p-4">
      {/* Who the payslip is for, and its status. */}
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white/85">
          AK
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-white">Ayesha Khan</p>
          <p className="truncate text-[11px] text-white/45">
            Senior Designer · December 2026
          </p>
        </div>

        <motion.span
          key={isPaid ? "paid" : "draft"}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 22 }}
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium",
            isPaid
              ? "bg-emerald-400/15 text-emerald-300"
              : "bg-white/7 text-white/55"
          )}
        >
          {isPaid ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
          {isPaid ? "Paid" : "Draft"}
        </motion.span>
      </div>

      {/* The lines of the payslip. */}
      <div className="mt-3.5 flex flex-col">
        <PayslipRow
          label="Basic salary"
          note="From the salary record"
          amountText={formatAmount(BASIC_SALARY)}
          amountClass="text-white/85"
          delay={FIRST_LINE_DELAY}
        />

        {PAYSLIP_LINES.map((line, index) => {
          let amountText = "+ " + formatAmount(line.amount);
          let amountClass = "text-emerald-300";
          if (line.kind === "subtract") {
            amountText = "− " + formatAmount(line.amount);
            amountClass = "text-rose-300";
          }

          return (
            <PayslipRow
              key={line.label}
              label={line.label}
              note={line.note}
              amountText={amountText}
              amountClass={amountClass}
              delay={FIRST_LINE_DELAY + LINE_GAP * (index + 1)}
            />
          );
        })}
      </div>

      {/* The total at the bottom, with the counting number. */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: COUNT_UP_DELAY - 0.2, duration: 0.2 }}
        className="mt-auto flex items-end justify-between border-t border-dashed border-white/15 pt-3"
      >
        <div>
          <p className="text-[11px] font-medium text-white/50">Net pay</p>
          <p className="text-[10px] text-white/30">Salary + attendance, counted for you</p>
        </div>
        <p className="text-right">
          <span className="mr-1 text-[11px] font-medium text-white/45">PKR</span>
          <span className="text-2xl font-semibold tracking-tight text-white tabular-nums">
            {formatAmount(shownNetPay)}
          </span>
        </p>
      </motion.div>
    </div>
  );
}

// One line of the payslip. It fades in from the left after "delay" seconds.
function PayslipRow(props: {
  label: string;
  note: string;
  amountText: string;
  amountClass: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: props.delay, duration: 0.2, ease: "easeOut" }}
      className="flex items-center justify-between gap-3 border-b border-white/6 py-1.5 last:border-b-0"
    >
      <div className="min-w-0">
        <p className="truncate text-[12px] text-white/80">{props.label}</p>
        <p className="truncate text-[10px] text-white/35">{props.note}</p>
      </div>
      <span className={cn("shrink-0 text-[12px] font-medium tabular-nums", props.amountClass)}>
        {props.amountText}
      </span>
    </motion.div>
  );
}

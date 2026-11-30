import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { monthLabel } from "@/types/payroll.types";
import { cn } from "@/lib/utils";

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// A small calendar to choose one month of one year. A month after the
// current month cannot be chosen.
export function MonthPicker(props: {
  year: number;
  month: number; // 1 to 12
  onChange: (year: number, month: number) => void;
}) {
  const [open, setOpen] = useState(false);
  // The year the grid is showing. It can differ from the chosen year while
  // the person moves with the arrows.
  const [shownYear, setShownYear] = useState(props.year);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // Every time the popover opens, start on the year that is chosen.
  function handleOpenChange(isOpen: boolean) {
    if (isOpen) {
      setShownYear(props.year);
    }
    setOpen(isOpen);
  }

  function chooseMonth(month: number) {
    props.onChange(shownYear, month);
    setOpen(false);
  }

  function isFutureMonth(month: number) {
    return shownYear === currentYear && month > currentMonth;
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          title="Installment month"
          className="h-8 w-44 justify-between px-3 font-normal"
        >
          {monthLabel(props.year, props.month)}
          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-64 p-3" align="start">
        {/* The year with its two arrows. */}
        <div className="mb-3 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setShownYear(shownYear - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <p className="text-sm font-medium tabular-nums">{shownYear}</p>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={shownYear >= currentYear}
            onClick={() => setShownYear(shownYear + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {SHORT_MONTHS.map((name, index) => {
            const month = index + 1;
            const isChosen = shownYear === props.year && month === props.month;

            return (
              <Button
                key={name}
                type="button"
                size="sm"
                variant={isChosen ? "default" : "ghost"}
                disabled={isFutureMonth(month)}
                className={cn("h-9", !isChosen && "font-normal")}
                onClick={() => chooseMonth(month)}
              >
                {name}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

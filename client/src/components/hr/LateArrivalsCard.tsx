import { Clock } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { formatTime } from '@/lib/date'

// One late check in. "title" is the main text of the line (a person's name
// or a day), "subtitle" is the small text under it.
export interface LateEntry {
  key: string
  title: string
  subtitle?: string
  checkIn: string | null
  minutesLate: number
}

// The office starts at 09:30. This tells how many minutes after that a
// check in moment was (local clock, the same one the server uses).
export function countMinutesLate(checkIn: string | null) {
  if (!checkIn) {
    return 0
  }
  const date = new Date(checkIn)
  const minutesOfDay = date.getHours() * 60 + date.getMinutes()
  return Math.max(0, minutesOfDay - (9 * 60 + 30))
}

// 75 -> "1h 15m late", 20 -> "20m late"
function writeMinutesLate(minutes: number) {
  if (minutes < 60) {
    return minutes + 'm late'
  }
  return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm late'
}

// A list of late check ins with the time of each one. Used on the employee
// profile, the employee's own dashboard and the attendance page of the HR.
export function LateArrivalsCard(props: {
  title: string
  description: string
  entries: LateEntry[]
  // The big number in the header, for example "3 days".
  summary?: string
  emptyText: string
}) {
  return (
    <Card className="gap-0 p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{props.title}</p>
          <p className="text-xs text-muted-foreground">{props.description}</p>
        </div>
        {props.summary ? (
          <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
            {props.summary}
          </span>
        ) : null}
      </div>

      {props.entries.length === 0 ? (
        <p className="mt-4 rounded-xl bg-muted/40 py-8 text-center text-sm text-muted-foreground">
          {props.emptyText}
        </p>
      ) : (
        <div className="mt-4 flex max-h-72 flex-col gap-3 overflow-y-auto pr-1">
          {props.entries.map((entry) => (
            <div key={entry.key} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Clock className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{entry.title}</p>
                {entry.subtitle ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {entry.subtitle}
                  </p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="text-sm font-medium tabular-nums">
                  {formatTime(entry.checkIn)}
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  {writeMinutesLate(entry.minutesLate)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

import { useState } from 'react'
import { ChevronDown, ChevronRight, Undo2 } from 'lucide-react'
import { Avatar } from '@/components/common/Avatar'
import { MeetingAttendanceDonut } from '@/components/meetings/MeetingAttendanceDonut'
import type { DonutSlice } from '@/components/meetings/MeetingAttendanceDonut'
import { TaskTypeBadge } from '@/components/tasks/TaskTypeBadge'
import { useHandedOverTasks } from '@/hooks/useTasks'
import { cn } from '@/lib/utils'
import { formatDate, getStatusLabel } from '@/types/task.types'
import type { HandedOverRecord } from '@/types/task.types'

// Colour for tasks that have no type.
const NO_TYPE_COLOR = '#94a3b8'

// One employee with all the tasks they left incomplete.
interface EmployeeGroup {
  employeeId: string
  name: string
  photo: string
  records: HandedOverRecord[]
}

// One task with everybody who left it incomplete.
interface TaskGroup {
  taskId: string
  title: string
  records: HandedOverRecord[]
}

// Group the records by employee, the one with the most incomplete tasks first.
function groupByEmployee(records: HandedOverRecord[]) {
  const groups: EmployeeGroup[] = []
  records.forEach((record) => {
    let group = groups.find((item) => item.employeeId === record.employee._id)
    if (!group) {
      group = {
        employeeId: record.employee._id,
        name: record.employee.name,
        photo: record.employee.photo,
        records: [],
      }
      groups.push(group)
    }
    group.records.push(record)
  })
  groups.sort((a, b) => b.records.length - a.records.length)
  return groups
}

// Group the records by task, the task that failed the most people first.
function groupByTask(records: HandedOverRecord[]) {
  const groups: TaskGroup[] = []
  records.forEach((record) => {
    let group = groups.find((item) => item.taskId === record.taskId)
    if (!group) {
      group = { taskId: record.taskId, title: record.title, records: [] }
      groups.push(group)
    }
    group.records.push(record)
  })
  groups.sort((a, b) => b.records.length - a.records.length)
  return groups
}

// How many different people held this task: everybody who left it incomplete,
// plus the person who has it now (counted once, even if they had it before).
function countPeople(group: TaskGroup) {
  const peopleIds: string[] = []
  group.records.forEach((record) => {
    if (!peopleIds.includes(record.employee._id)) {
      peopleIds.push(record.employee._id)
    }
  })
  const holder = group.records[0].currentHolder
  if (holder && !peopleIds.includes(holder._id)) {
    peopleIds.push(holder._id)
  }
  return peopleIds.length
}

// The "Left incomplete" panel.
//
// A task that was reassigned stays "incomplete" for every person who passed it
// on. mode="employee" shows my own records; mode="organization" shows everybody,
// either by employee or by task.
export function HandedOverTasksPanel(props: { mode: 'employee' | 'organization' }) {
  const query = useHandedOverTasks()
  const records = query.data || []

  const [view, setView] = useState<'employee' | 'task'>('employee')
  // The employee whose tasks are opened in the "By employee" view.
  const [openEmployeeId, setOpenEmployeeId] = useState('')

  const employeeGroups = groupByEmployee(records)
  const taskGroups = groupByTask(records)
  const mostForOneEmployee = employeeGroups.length > 0 ? employeeGroups[0].records.length : 0

  // Donut for the employee dashboard: my incomplete tasks by type.
  const typeSlices: DonutSlice[] = []
  records.forEach((record) => {
    const key = record.taskType ? record.taskType._id : 'none'
    const name = record.taskType ? record.taskType.name : 'No type'
    const color = record.taskType ? record.taskType.color : NO_TYPE_COLOR
    const slice = typeSlices.find((item) => item.key === key)
    if (slice) {
      slice.value += 1
    } else {
      typeSlices.push({ key: key, name: name, value: 1, color: color })
    }
  })
  typeSlices.sort((a, b) => b.value - a.value)

  let subtitle = records.length + (records.length === 1 ? ' task' : ' tasks') + ' taken away before it was finished'
  if (props.mode === 'organization') {
    subtitle = records.length + ' left incomplete by ' + employeeGroups.length + (employeeGroups.length === 1 ? ' employee' : ' employees')
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
            <Undo2 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-semibold leading-tight">Left incomplete</h2>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        {props.mode === 'organization' ? (
          <div className="inline-flex rounded-lg border p-0.5 text-xs font-medium">
            <ViewButton label="By employee" active={view === 'employee'} onClick={() => setView('employee')} />
            <ViewButton label="By task" active={view === 'task'} onClick={() => setView('task')} />
          </div>
        ) : null}
      </div>

      {query.isLoading ? (
        <div className="h-48 animate-pulse bg-muted/40" />
      ) : records.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-muted-foreground">
          {props.mode === 'organization'
            ? 'No task was taken away from anybody yet.'
            : 'No task was taken away from you.'}
        </p>
      ) : props.mode === 'employee' ? (
        // --- Employee dashboard: donut by type + the list ---
        <div className="grid gap-4 p-4 lg:grid-cols-3">
          <div className="flex flex-col gap-3">
            <MeetingAttendanceDonut title="By type" slices={typeSlices} centerLabel="tasks" />
            <ul className="flex flex-col gap-1.5">
              {typeSlices.map((slice) => (
                <li key={slice.key} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
                  <span className="min-w-0 flex-1 truncate">{slice.name}</span>
                  <span className="font-semibold tabular-nums">{slice.value}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto lg:col-span-2">
            {records.map((record) => (
              <li key={record._id}>
                <RecordLine record={record} />
              </li>
            ))}
          </ul>
        </div>
      ) : view === 'employee' ? (
        // --- Organization, by employee: bars, click to open the tasks ---
        <ul className="flex flex-col gap-2 p-4">
          {employeeGroups.map((group) => {
            const isOpen = openEmployeeId === group.employeeId
            const barWidth = (group.records.length / mostForOneEmployee) * 100
            return (
              <li key={group.employeeId} className="rounded-xl border border-border/60">
                <button
                  type="button"
                  onClick={() => setOpenEmployeeId(isOpen ? '' : group.employeeId)}
                  className="flex w-full items-center gap-3 p-3 text-left"
                >
                  <Avatar name={group.name} photo={group.photo} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{group.name}</p>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-amber-500" style={{ width: barWidth + '%' }} />
                    </span>
                  </div>
                  <span className="text-lg font-bold tabular-nums">{group.records.length}</span>
                  {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                {isOpen ? (
                  <ul className="flex flex-col gap-2 border-t border-border/60 p-3">
                    {group.records.map((record) => (
                      <li key={record._id}>
                        <RecordLine record={record} />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : (
        // --- Organization, by task: who failed to complete each task ---
        <ul className="flex max-h-[32rem] flex-col gap-2 overflow-y-auto p-4">
          {taskGroups.map((group) => (
            <li key={group.taskId} className="rounded-xl border border-border/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-sm font-semibold">{group.title}</p>
                <TaskTypeBadge taskType={group.records[0].taskType} />
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  Now: {getStatusLabel(group.records[0].currentStatus)}
                  {group.records[0].currentHolder ? ' (' + group.records[0].currentHolder.name + ')' : ''}
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  Passed through {countPeople(group)} {countPeople(group) === 1 ? 'person' : 'people'}
                </span>
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  {group.records.length} not completed
                </span>
              </div>
              <ul className="mt-2 flex flex-col gap-1.5">
                {group.records.map((record) => (
                  <li key={record._id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <Avatar name={record.employee.name} photo={record.employee.photo} size="xs" />
                    <span className="font-medium">{record.employee.name}</span>
                    <span className="text-muted-foreground">
                      → {record.handedTo ? record.handedTo.name : 'someone'} · {formatDate(record.at)}
                      {record.reason ? ' · ' + record.reason : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ViewButton(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        'rounded-md px-3 py-1.5 transition-colors',
        props.active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      {props.label}
    </button>
  )
}

// One incomplete task: title, type, who got it next, and why.
function RecordLine(props: { record: HandedOverRecord }) {
  const record = props.record
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{record.title}</p>
        <TaskTypeBadge taskType={record.taskType} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Handed to {record.handedTo ? record.handedTo.name : 'someone'} on {formatDate(record.at)} · Now:{' '}
        {getStatusLabel(record.currentStatus)}
        {record.reason ? ' · ' + record.reason : ''}
      </p>
    </div>
  )
}

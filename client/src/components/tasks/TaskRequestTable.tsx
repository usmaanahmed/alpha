import { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
} from '@tanstack/react-table'
import type {
  ColumnDef,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
} from '@tanstack/react-table'
import { ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTableShell } from '@/components/table/DataTableShell'
import { DataTableToolbar } from '@/components/table/DataTableToolbar'
import { DataTableViewOptions } from '@/components/table/DataTableViewOptions'
import { DataTablePagination } from '@/components/table/DataTablePagination'
import { DataTableColumnHeader } from '@/components/table/DataTableColumnHeader'
import { isOneOf, countValues } from '@/components/table/facets'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { TaskPriorityFlag } from '@/components/tasks/TaskPriorityFlag'
import { RequestStatusBadge } from '@/components/requests/RequestStatusBadge'
import { RequestDecisionCell } from '@/components/requests/RequestDecisionCell'
import { formatRequestDateTime, REQUEST_STATUS_OPTIONS } from '@/types/request.types'
import { formatDate } from '@/types/task.types'
import type { TaskRequest } from '@/types/taskRequest.types'

// The task requests, one row each.
//
// For an employee (showEmployee false) it is "my requests". For the people
// who answer (showEmployee true) it is the requests of their people, with the
// Approve and Reject buttons on every pending row.
export function TaskRequestTable(props: {
  data: TaskRequest[]
  isLoading: boolean
  isFetching?: boolean
  showEmployee: boolean
  onAnswer?: (request: TaskRequest, decision: 'approve' | 'reject') => void
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [searchText, setSearchText] = useState('')

  const columns: ColumnDef<TaskRequest>[] = []

  if (props.showEmployee) {
    columns.push({
      id: 'employeeName',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Employee" />,
      accessorFn: (request) => (request.employee ? request.employee.name : ''),
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.employee?.name || 'Employee removed'}
            photo={row.original.employee?.photo || ''}
            subtitle={row.original.employee?.roleName || ''}
          />
        </div>
      ),
    })
  }

  columns.push(
    {
      id: 'createdAt',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Sent" />,
      accessorFn: (request) => request.createdAt,
      cell: ({ row }) => (
        <span className="text-xs">{formatRequestDateTime(row.original.createdAt)}</span>
      ),
    },
    {
      accessorKey: 'title',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Task" />,
      cell: ({ row }) => (
        <div className="flex max-w-72 flex-col">
          <span className="font-medium">{row.original.title}</span>
          {row.original.description ? (
            <span className="line-clamp-2 text-xs text-muted-foreground">
              {row.original.description}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: 'priority',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Priority" />,
      size: 110,
      cell: ({ row }) => <TaskPriorityFlag priority={row.original.priority} />,
    },
    {
      id: 'dueDate',
      header: 'Due',
      enableSorting: false,
      size: 110,
      cell: ({ row }) => <span className="text-xs">{formatDate(row.original.dueDate)}</span>,
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
      filterFn: isOneOf,
      size: 100,
      cell: ({ row }) => <RequestStatusBadge status={row.original.status} />,
    },
    {
      id: 'decision',
      header: 'Answer',
      enableSorting: false,
      cell: ({ row }) => (
        <RequestDecisionCell
          status={row.original.status}
          decidedAt={row.original.decidedAt}
          decidedByName={row.original.decidedByName}
          decisionNote={row.original.decisionNote}
        />
      ),
    }
  )

  if (props.onAnswer) {
    const onAnswer = props.onAnswer

    columns.push({
      id: 'actions',
      header: '',
      enableHiding: false,
      size: 170,
      cell: ({ row }) => {
        if (row.original.status !== 'pending') {
          return null
        }

        return (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => onAnswer(row.original, 'approve')}>
              Approve
            </Button>
            <Button size="sm" variant="outline" onClick={() => onAnswer(row.original, 'reject')}>
              Reject
            </Button>
          </div>
        )
      },
    })
  }

  const table = useReactTable({
    data: props.data,
    columns: columns,
    state: {
      sorting: sorting,
      columnFilters: columnFilters,
      columnVisibility: columnVisibility,
      globalFilter: searchText,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setSearchText,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 25 },
    },
  })

  const ticked = (table.getColumn('status')?.getFilterValue() as string[]) || []
  const isFiltered = columnFilters.length > 0 || searchText !== ''

  return (
    <div className="flex flex-col gap-3">
      <DataTableToolbar
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder={props.showEmployee ? 'Search employee or task...' : 'Search...'}
        filterGroups={[
          {
            id: 'status',
            title: 'Status',
            options: REQUEST_STATUS_OPTIONS,
            counts: countValues(props.data, (request) => request.status),
            selected: ticked,
            onChange: (next) =>
              table.getColumn('status')?.setFilterValue(next.length === 0 ? undefined : next),
          },
        ]}
        isFiltered={isFiltered}
        onReset={() => {
          setColumnFilters([])
          setSearchText('')
        }}
        shownCount={table.getFilteredRowModel().rows.length}
        totalCount={props.data.length}
        right={<DataTableViewOptions table={table} />}
      />

      <DataTableShell
        table={table}
        isLoading={props.isLoading}
        isFetching={props.isFetching}
        emptyIcon={<ClipboardList className="h-5 w-5" />}
        emptyTitle="No task request found"
        emptyDescription="A request shows here after an employee asks for a task."
      />

      <DataTablePagination table={table} itemName="Request" itemNamePlural="Requests" />
    </div>
  )
}

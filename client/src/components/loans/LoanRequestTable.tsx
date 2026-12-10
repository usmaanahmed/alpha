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
import { Car, HandCoins } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTableShell } from '@/components/table/DataTableShell'
import { DataTableToolbar } from '@/components/table/DataTableToolbar'
import { DataTableViewOptions } from '@/components/table/DataTableViewOptions'
import { DataTablePagination } from '@/components/table/DataTablePagination'
import { DataTableColumnHeader } from '@/components/table/DataTableColumnHeader'
import { isOneOf, countValues } from '@/components/table/facets'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { DownPaymentStatusBadge } from '@/components/loans/DownPaymentStatusBadge'
import { RequestStatusBadge } from '@/components/requests/RequestStatusBadge'
import { RequestDecisionCell } from '@/components/requests/RequestDecisionCell'
import { formatMoney } from '@/types/salary.types'
import { formatRequestDateTime, REQUEST_STATUS_OPTIONS } from '@/types/request.types'
import type { LoanRequest } from '@/types/loanRequest.types'

// The loan requests, one row each.
//
// For an employee (showEmployee false) it is "my requests". For the people
// who answer (showEmployee true) it is everybody's, with the Approve and
// Reject buttons on every pending row.
export function LoanRequestTable(props: {
  data: LoanRequest[]
  isLoading: boolean
  isFetching?: boolean
  showEmployee: boolean
  onAnswer?: (request: LoanRequest, decision: 'approve' | 'reject') => void
  // Shows a "Mark as paid" button on the car loans whose down payment is pending.
  onMarkDownPaymentPaid?: (request: LoanRequest) => void
  // The down payments page only has approved car loans, so it has no use for
  // the status and answer columns.
  hideAnswerColumns?: boolean
  emptyTitle?: string
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [searchText, setSearchText] = useState('')

  const columns: ColumnDef<LoanRequest>[] = []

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
      header: ({ column }) => <DataTableColumnHeader column={column} title="Applied" />,
      accessorFn: (request) => request.createdAt,
      cell: ({ row }) => (
        <span className="text-xs">{formatRequestDateTime(row.original.createdAt)}</span>
      ),
    },
    {
      id: 'loanType',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Type" />,
      accessorFn: (request) => (request.loanType === 'car' ? 'Car Loan' : 'Loan'),
      size: 100,
      cell: ({ row }) => {
        const request = row.original

        if (request.loanType !== 'car') {
          return <span>Loan</span>
        }

        // A car loan: say which car it is.
        return (
          <div className="flex flex-col text-xs">
            <span className="flex items-center gap-1 text-sm font-medium">
              <Car className="h-3.5 w-3.5" /> Car Loan
            </span>
            <span>
              {request.carCompany} {request.carName}
            </span>
            <span className="text-muted-foreground">
              {request.carCondition === 'new' ? 'Brand new' : 'Used'} · {request.carModelYear} ·{' '}
              {request.carCc} cc
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: 'amount',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" />,
      size: 130,
      cell: ({ row }) => (
        <div className="text-right tabular-nums">
          {formatMoney(row.original.amount)}
          {row.original.loanType === 'car' ? (
            <div className="text-xs text-muted-foreground">car price</div>
          ) : null}
        </div>
      ),
    },
    {
      id: 'reason',
      header: 'Reason',
      enableSorting: false,
      cell: ({ row }) => (
        <span className="line-clamp-2 max-w-60 text-xs" title={row.original.reason}>
          {row.original.reason || '-'}
        </span>
      ),
    },
    {
      id: 'plan',
      header: 'Payment plan',
      enableSorting: false,
      cell: ({ row }) => {
        const request = row.original

        if (request.loanType !== 'car') {
          return (
            <span className="text-xs">
              {request.months} months x {formatMoney(request.employeeMonthly)}
            </span>
          )
        }

        // A car loan that is not approved has no split yet: the approver
        // types the down payment percent when approving.
        if (request.downPaymentStatus === 'none') {
          if (request.status === 'pending') {
            return (
              <span className="text-xs text-muted-foreground">
                Set when the request is approved
              </span>
            )
          }

          return <span className="text-xs text-muted-foreground">-</span>
        }

        // An approved car loan: say what each side pays.
        return (
          <div className="flex flex-col text-xs">
            <span>
              Down payment ({request.downPaymentPercent}%): {formatMoney(request.employeeDownPayment)} employee /{' '}
              {formatMoney(request.companyDownPayment)} company
            </span>
            <span>
              {request.months} months: {formatMoney(request.employeeMonthly)} employee /{' '}
              {formatMoney(request.companyMonthly)} company
            </span>
          </div>
        )
      },
    },
    {
      id: 'downPayment',
      header: 'Down payment',
      enableSorting: false,
      size: 120,
      cell: ({ row }) => {
        const request = row.original

        if (request.downPaymentStatus === 'none') {
          return <span className="text-xs text-muted-foreground">-</span>
        }

        return (
          <div className="flex flex-col items-start gap-0.5">
            <DownPaymentStatusBadge status={request.downPaymentStatus} />
            {request.downPaymentStatus === 'paid' ? (
              <span className="text-xs text-muted-foreground">
                {formatRequestDateTime(request.downPaymentPaidAt)}
              </span>
            ) : null}
          </div>
        )
      },
    }
  )

  if (!props.hideAnswerColumns) {
    columns.push(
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
  }

  if (props.onMarkDownPaymentPaid) {
    const onMarkDownPaymentPaid = props.onMarkDownPaymentPaid

    columns.push({
      id: 'markPaid',
      header: '',
      enableHiding: false,
      size: 130,
      cell: ({ row }) => {
        if (row.original.downPaymentStatus !== 'pending') {
          return null
        }

        return (
          <Button size="sm" onClick={() => onMarkDownPaymentPaid(row.original)}>
            Mark as paid
          </Button>
        )
      },
    })
  }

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
        searchPlaceholder={props.showEmployee ? 'Search employee name...' : 'Search...'}
        filterGroups={
          props.hideAnswerColumns ? [] : [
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
        emptyIcon={<HandCoins className="h-5 w-5" />}
        emptyTitle={props.emptyTitle || 'No loan request found'}
        emptyDescription="A request shows here after an employee applies for a loan."
      />

      <DataTablePagination table={table} itemName="Request" itemNamePlural="Requests" />
    </div>
  )
}

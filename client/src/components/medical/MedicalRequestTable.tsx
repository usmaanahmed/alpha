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
import { Stethoscope } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DataTableShell } from '@/components/table/DataTableShell'
import { DataTableToolbar } from '@/components/table/DataTableToolbar'
import { DataTableViewOptions } from '@/components/table/DataTableViewOptions'
import { DataTablePagination } from '@/components/table/DataTablePagination'
import { DataTableColumnHeader } from '@/components/table/DataTableColumnHeader'
import { isOneOf, countValues } from '@/components/table/facets'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { AttachmentIcon } from '@/components/tasks/AttachmentIcon'
import { RequestStatusBadge } from '@/components/requests/RequestStatusBadge'
import { RequestDecisionCell } from '@/components/requests/RequestDecisionCell'
import { shortFileName } from '@/lib/attachment'
import { formatMoney, formatSalaryDate } from '@/types/salary.types'
import { formatRequestDateTime, REQUEST_STATUS_OPTIONS } from '@/types/request.types'
import { getMedicalDocumentUrl } from '@/types/medical.types'
import type { MedicalClaim } from '@/types/medical.types'

// The medical requests, one row each.
//
// For an employee (showEmployee false) it is "my requests". For the people
// who answer (showEmployee true) it is everybody's, with the Approve and
// Reject buttons on every pending row.
export function MedicalRequestTable(props: {
  data: MedicalClaim[]
  isLoading: boolean
  isFetching?: boolean
  showEmployee: boolean
  onAnswer?: (claim: MedicalClaim, decision: 'approve' | 'reject') => void
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [searchText, setSearchText] = useState('')

  const columns: ColumnDef<MedicalClaim>[] = []

  if (props.showEmployee) {
    columns.push({
      id: 'employeeName',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Employee" />,
      accessorFn: (claim) => (claim.employee ? claim.employee.name : ''),
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.employee?.name || 'Employee removed'}
            photo={row.original.employee?.photo || ''}
            subtitle={row.original.employee?.designation || ''}
          />
        </div>
      ),
    })
  }

  columns.push(
    {
      id: 'createdAt',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Applied" />,
      accessorFn: (claim) => claim.createdAt,
      cell: ({ row }) => (
        <span className="text-xs">{formatRequestDateTime(row.original.createdAt)}</span>
      ),
    },
    {
      accessorKey: 'claimDate',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Treatment" />,
      size: 120,
      cell: ({ row }) => formatSalaryDate(row.original.claimDate),
    },
    {
      accessorKey: 'amount',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" />,
      size: 120,
      cell: ({ row }) => (
        <span className="block text-right tabular-nums">{formatMoney(row.original.amount)}</span>
      ),
    },
    {
      accessorKey: 'note',
      header: 'Note',
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block max-w-48 whitespace-normal text-xs">{row.original.note || '-'}</span>
      ),
    },
    {
      id: 'documents',
      header: 'Documents',
      enableSorting: false,
      cell: ({ row }) => {
        const documents = row.original.documents || []

        if (documents.length === 0) {
          return '-'
        }

        return (
          <div className="flex flex-col gap-0.5">
            {documents.map((document) => (
              <a
                key={document._id}
                href={getMedicalDocumentUrl(document.fileName)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-xs text-primary hover:underline"
              >
                <AttachmentIcon mimeType={document.mimeType} />
                {shortFileName(document.originalName, 24)}
              </a>
            ))}
          </div>
        )
      },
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
        searchPlaceholder={props.showEmployee ? 'Search employee name...' : 'Search...'}
        filterGroups={[
          {
            id: 'status',
            title: 'Status',
            options: REQUEST_STATUS_OPTIONS,
            counts: countValues(props.data, (claim) => claim.status),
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
        emptyIcon={<Stethoscope className="h-5 w-5" />}
        emptyTitle="No medical request found"
        emptyDescription="A request shows here after an employee applies for the medical facility."
      />

      <DataTablePagination table={table} itemName="Request" itemNamePlural="Requests" />
    </div>
  )
}

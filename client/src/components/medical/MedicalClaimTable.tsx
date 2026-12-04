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
import { DataTableShell } from '@/components/table/DataTableShell'
import { DataTableToolbar } from '@/components/table/DataTableToolbar'
import { DataTableViewOptions } from '@/components/table/DataTableViewOptions'
import { DataTablePagination } from '@/components/table/DataTablePagination'
import { DataTableColumnHeader } from '@/components/table/DataTableColumnHeader'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { formatMoney, formatSalaryDate } from '@/types/salary.types'
import type { MedicalClaim } from '@/types/medical.types'

// Every medical claim, one row each.
export function MedicalClaimTable(props: {
  data: MedicalClaim[]
  isLoading: boolean
  isFetching?: boolean
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [searchText, setSearchText] = useState('')

  const columns: ColumnDef<MedicalClaim>[] = [
    {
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
    },
    {
      accessorKey: 'claimDate',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Date" />,
      size: 130,
      cell: ({ row }) => formatSalaryDate(row.original.claimDate),
    },
    {
      accessorKey: 'year',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Year" />,
      size: 90,
    },
    {
      accessorKey: 'amount',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" />,
      size: 130,
      cell: ({ row }) => (
        <span className="block text-right tabular-nums">{formatMoney(row.original.amount)}</span>
      ),
    },
    {
      accessorKey: 'note',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Note" />,
      cell: ({ row }) => row.original.note || '-',
    },
  ]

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

  const isFiltered = columnFilters.length > 0 || searchText !== ''

  return (
    <div className="flex flex-col gap-3">
      <DataTableToolbar
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search employee name..."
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
        emptyTitle="No medical claim found"
        emptyDescription="A claim shows here after you apply it from the Apply Medical page."
      />

      <DataTablePagination table={table} itemName="Claim" itemNamePlural="Claims" />
    </div>
  )
}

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
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { formatMoney } from '@/types/salary.types'
import type { MedicalEmployee } from '@/types/medical.types'

// An amount, always with two decimals and lined up on the right.
function Money(props: { amount: number }) {
  return (
    <span className="block text-right tabular-nums">{formatMoney(props.amount)}</span>
  )
}

// The employees of the "Apply Medical" page.
export function MedicalEmployeeTable(props: {
  data: MedicalEmployee[]
  isLoading: boolean
  isFetching?: boolean
  onApply: (employee: MedicalEmployee) => void
}) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [searchText, setSearchText] = useState('')

  const columns: ColumnDef<MedicalEmployee>[] = [
    {
      id: 'name',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Employee" />,
      accessorFn: (employee) => employee.name,
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.name}
            photo={row.original.photo}
            subtitle={row.original.designation || row.original.roleName}
          />
        </div>
      ),
    },
    {
      id: 'grossSalary',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Gross Salary" />,
      accessorFn: (employee) => employee.grossSalary ?? 0,
      size: 130,
      cell: ({ row }) =>
        row.original.grossSalary === null ? (
          <span className="block text-right">-</span>
        ) : (
          <Money amount={row.original.grossSalary} />
        ),
    },
    {
      accessorKey: 'yearlyLimit',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Yearly Limit" />,
      size: 130,
      cell: ({ row }) => <Money amount={row.original.yearlyLimit} />,
    },
    {
      accessorKey: 'usedAmount',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Used This Year" />,
      size: 140,
      cell: ({ row }) => <Money amount={row.original.usedAmount} />,
    },
    {
      accessorKey: 'remainingAmount',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Left" />,
      size: 130,
      cell: ({ row }) => (
        <span className="block text-right font-medium tabular-nums">
          {formatMoney(row.original.remainingAmount)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      enableHiding: false,
      size: 150,
      cell: ({ row }) => (
        <Button
          size="sm"
          // No salary means no limit, and a used up limit has nothing left.
          disabled={row.original.remainingAmount <= 0}
          title={row.original.grossSalary === null ? 'This employee has no salary yet' : ''}
          onClick={() => props.onApply(row.original)}
        >
          Apply Medical
        </Button>
      ),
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
        emptyTitle="No employee found"
        emptyDescription="Change the search, or add employees first."
      />

      <DataTablePagination table={table} itemName="Employee" itemNamePlural="Employees" />
    </div>
  )
}

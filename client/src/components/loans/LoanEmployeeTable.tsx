import { useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table";
import type {
  ColumnDef,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
} from "@tanstack/react-table";
import { HandCoins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTableShell } from "@/components/table/DataTableShell";
import { DataTableToolbar } from "@/components/table/DataTableToolbar";
import { DataTableViewOptions } from "@/components/table/DataTableViewOptions";
import { DataTablePagination } from "@/components/table/DataTablePagination";
import { DataTableColumnHeader } from "@/components/table/DataTableColumnHeader";
import { EmployeeAvatar } from "@/components/common/EmployeeAvatar";
import { formatMoney } from "@/types/salary.types";
import type { LoanEmployee } from "@/types/loan.types";

// The employees of the "Apply Loan" page.
export function LoanEmployeeTable(props: {
  data: LoanEmployee[];
  isLoading: boolean;
  isFetching?: boolean;
  onApply: (employee: LoanEmployee) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [searchText, setSearchText] = useState("");

  const columns: ColumnDef<LoanEmployee>[] = [
    {
      id: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Employee" />
      ),
      accessorFn: (employee) => employee.name,
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.name}
            photo={row.original.photo}
            subtitle={row.original.roleName}
          />
        </div>
      ),
    },
    {
      accessorKey: "email",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Email" />
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.email}</span>
      ),
    },
    {
      accessorKey: "designation",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Designation" />
      ),
      cell: ({ row }) => row.original.designation || "-",
    },
    {
      id: "grossSalary",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Gross Salary" />
      ),
      accessorFn: (employee) => employee.grossSalary ?? 0,
      size: 130,
      cell: ({ row }) => (
        <span className="block text-right tabular-nums">
          {row.original.grossSalary === null
            ? "-"
            : formatMoney(row.original.grossSalary)}
        </span>
      ),
    },
    {
      id: "maxLoanAmount",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Eligible Loan Amount" />
      ),
      accessorFn: (employee) => employee.maxLoanAmount,
      size: 160,
      cell: ({ row }) => (
        <span className="block text-right tabular-nums font-medium">
          {formatMoney(row.original.maxLoanAmount)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableHiding: false,
      size: 120,
      cell: ({ row }) => (
        <Button size="sm" onClick={() => props.onApply(row.original)}>
          Apply Loan
        </Button>
      ),
    },
  ];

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
  });

  const isFiltered = columnFilters.length > 0 || searchText !== "";

  return (
    <div className="flex flex-col gap-3">
      <DataTableToolbar
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search employee name..."
        isFiltered={isFiltered}
        onReset={() => {
          setColumnFilters([]);
          setSearchText("");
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
        emptyTitle="No employee found"
        emptyDescription="Change the search, or add employees first."
      />

      <DataTablePagination table={table} itemName="Employee" itemNamePlural="Employees" />
    </div>
  );
}

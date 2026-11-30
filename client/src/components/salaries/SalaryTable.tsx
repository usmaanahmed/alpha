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
import { Wallet } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { DataTableShell } from "@/components/table/DataTableShell";
import { DataTableToolbar } from "@/components/table/DataTableToolbar";
import { DataTableViewOptions } from "@/components/table/DataTableViewOptions";
import { DataTablePagination } from "@/components/table/DataTablePagination";
import { DataTableColumnHeader } from "@/components/table/DataTableColumnHeader";
import { DataTableRowActions } from "@/components/table/DataTableRowActions";
import { EmployeeAvatar } from "@/components/common/EmployeeAvatar";
import { formatMoney, formatSalaryDate } from "@/types/salary.types";
import type { Salary } from "@/types/salary.types";

// An amount, always with two decimals and always lined up on the right, so a
// whole column of money can be read at a glance.
function Money(props: { amount: number }) {
  return (
    <span className="block text-right tabular-nums">
      {formatMoney(props.amount)}
    </span>
  );
}

// canDelete comes from the permissions of the logged in person.
// The server checks the same permission again.
interface SalaryTableProps {
  data: Salary[];
  isLoading: boolean;
  isFetching?: boolean;
  canDelete: boolean;
  onView: (salary: Salary) => void;
  onDelete: (salary: Salary) => void;
}

export function SalaryTable(props: SalaryTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [searchText, setSearchText] = useState("");

  const columns: ColumnDef<Salary>[] = [
    {
      id: "employee",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Employee" />
      ),
      // The search box and the "sort by employee name" both read this text.
      accessorFn: (salary) => salary.employee?.name || "",
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.employee?.name || "Employee removed"}
            photo={row.original.employee?.photo || ""}
            subtitle={row.original.employee?.designation || ""}
          />
        </div>
      ),
    },
    {
      id: "grossSalary",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Gross" />
      ),
      // The amount the admin typed.
      accessorFn: (salary) => salary.breakdown.grossSalary,
      size: 120,
      cell: ({ row }) => <Money amount={row.original.breakdown.grossSalary} />,
    },
    {
      id: "basicSalary",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Basic" />
      ),
      accessorFn: (salary) => salary.breakdown.basicSalary,
      size: 120,
      cell: ({ row }) => <Money amount={row.original.breakdown.basicSalary} />,
    },
    {
      id: "houseRent",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="House rent" />
      ),
      accessorFn: (salary) => salary.breakdown.houseRent,
      size: 120,
      cell: ({ row }) => <Money amount={row.original.breakdown.houseRent} />,
    },
    {
      id: "utilities",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Utilities" />
      ),
      accessorFn: (salary) => salary.breakdown.utilities,
      size: 120,
      cell: ({ row }) => <Money amount={row.original.breakdown.utilities} />,
    },
    {
      id: "medical",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Medical" />
      ),
      accessorFn: (salary) => salary.breakdown.medical,
      size: 110,
      cell: ({ row }) => <Money amount={row.original.breakdown.medical} />,
    },
    {
      id: "totalDeductions",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Deductions" />
      ),
      accessorFn: (salary) => salary.breakdown.totalDeductions,
      size: 120,
      cell: ({ row }) => (
        <span className="block text-right tabular-nums text-destructive">
          {formatMoney(row.original.breakdown.totalDeductions)}
        </span>
      ),
    },
    {
      id: "netSalary",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Net" />
      ),
      // What a normal month pays, before late arrivals and half days.
      accessorFn: (salary) => salary.breakdown.netSalary,
      size: 120,
      cell: ({ row }) => (
        <span className="block text-right font-semibold tabular-nums">
          {formatMoney(row.original.breakdown.netSalary)}
        </span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created" />
      ),
      size: 120,
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatSalaryDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableHiding: false,
      size: 48,
      cell: ({ row }) => (
        <DataTableRowActions>
          <DropdownMenuItem onClick={() => props.onView(row.original)}>
            View
          </DropdownMenuItem>
          {props.canDelete ? (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => props.onDelete(row.original)}
            >
              Delete
            </DropdownMenuItem>
          ) : null}
        </DataTableRowActions>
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
        emptyIcon={<Wallet className="h-5 w-5" />}
        emptyTitle="No salary structure found"
        emptyDescription="Change the filters, or write the first salary structure."
      />

      <DataTablePagination table={table} itemName="Salary" itemNamePlural="Salaries" />
    </div>
  );
}

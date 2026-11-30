import { useState } from "react";
import type { ReactNode } from "react";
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
import { Banknote, HandCoins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTableShell } from "@/components/table/DataTableShell";
import { DataTableToolbar } from "@/components/table/DataTableToolbar";
import { DataTableViewOptions } from "@/components/table/DataTableViewOptions";
import { DataTablePagination } from "@/components/table/DataTablePagination";
import { DataTableColumnHeader } from "@/components/table/DataTableColumnHeader";
import { EmployeeAvatar } from "@/components/common/EmployeeAvatar";
import { formatMoney } from "@/types/salary.types";
import type { PendingLoan } from "@/types/loan.types";

// An amount, always with two decimals and lined up on the right.
function Money(props: { amount: number }) {
  return (
    <span className="block text-right tabular-nums">
      {formatMoney(props.amount)}
    </span>
  );
}

// The loans that still have an amount left to collect.
export function PendingLoanTable(props: {
  data: PendingLoan[];
  isLoading: boolean;
  isFetching?: boolean;
  onCollect: (loan: PendingLoan) => void;
  // The month picker, drawn on the same line as the search box.
  monthPicker?: ReactNode;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [searchText, setSearchText] = useState("");

  const columns: ColumnDef<PendingLoan>[] = [
    {
      id: "employeeName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Employee Name" />
      ),
      accessorFn: (loan) => (loan.employee ? loan.employee.name : ""),
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.employee?.name || "Employee removed"}
            photo={row.original.employee?.photo || ""}
          />
        </div>
      ),
    },
    {
      id: "designation",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Designation" />
      ),
      accessorFn: (loan) => (loan.employee ? loan.employee.designation : ""),
      cell: ({ row }) => row.original.employee?.designation || "-",
    },
    {
      accessorKey: "totalLoan",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Total Loan" />
      ),
      size: 130,
      cell: ({ row }) => <Money amount={row.original.totalLoan} />,
    },
    {
      accessorKey: "monthlyInstallment",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Monthly Installment" />
      ),
      size: 150,
      cell: ({ row }) => <Money amount={row.original.monthlyInstallment} />,
    },
    {
      accessorKey: "loanPaid",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Loan Paid" />
      ),
      size: 130,
      cell: ({ row }) => <Money amount={row.original.loanPaid} />,
    },
    {
      accessorKey: "remainingAmount",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Remaining Amount" />
      ),
      size: 150,
      cell: ({ row }) => <Money amount={row.original.remainingAmount} />,
    },
    {
      id: "collect",
      header: "Collect",
      enableHiding: false,
      size: 80,
      cell: ({ row }) => (
        <Button
          size="icon"
          variant="outline"
          title="Collect installment"
          // Primary color like the rest of the dashboard. On hover the button
          // fills with the primary color, the icon turns white and it lifts a little.
          className="border-primary/30 bg-primary/10 text-primary transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-primary-foreground hover:shadow-md hover:shadow-primary/30"
          onClick={() => props.onCollect(row.original)}
        >
          <Banknote className="h-4 w-4" />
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
        leading={props.monthPicker}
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
        emptyTitle="No pending installment"
        emptyDescription="A loan shows here after you apply it from the Apply Loan page."
      />

      <DataTablePagination table={table} itemName="Pending Installment" itemNamePlural="Pending Installments" />
    </div>
  );
}

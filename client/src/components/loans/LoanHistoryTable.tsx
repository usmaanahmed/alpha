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
import { ChevronRight, HandCoins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTableShell } from "@/components/table/DataTableShell";
import { DataTableToolbar } from "@/components/table/DataTableToolbar";
import { DataTableViewOptions } from "@/components/table/DataTableViewOptions";
import { DataTablePagination } from "@/components/table/DataTablePagination";
import { DataTableColumnHeader } from "@/components/table/DataTableColumnHeader";
import { EmployeeAvatar } from "@/components/common/EmployeeAvatar";
import { cn } from "@/lib/utils";
import { formatMoney, formatSalaryDate } from "@/types/salary.types";
import { formatLoanMonth } from "@/types/loan.types";
import type { EmployeeLoanGroup, LoanHistoryItem } from "@/types/loan.types";

// An amount, always with two decimals and lined up on the right.
function Money(props: { amount: number }) {
  return (
    <span className="block text-right tabular-nums">
      {formatMoney(props.amount)}
    </span>
  );
}

// The green "Completed" or the blue "Running" label of one loan.
function LoanStatusBadge(props: { status: "active" | "completed" }) {
  if (props.status === "completed") {
    return (
      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
        Completed
      </Badge>
    );
  }

  return (
    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Running</Badge>
  );
}

// What opens under an employee: one line for each loan of that employee.
function EmployeeLoanList(props: { loans: LoanHistoryItem[] }) {
  return (
    <div className="overflow-x-auto px-4 py-3">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="py-1.5 pr-4 font-medium">Loan Taken</th>
            <th className="py-1.5 pr-4 text-right font-medium">Loan Amount</th>
            <th className="py-1.5 pr-4 text-right font-medium">Installment</th>
            <th className="py-1.5 pr-4 text-right font-medium">Paid</th>
            <th className="py-1.5 pr-4 text-right font-medium">Remaining</th>
            <th className="py-1.5 pr-4 font-medium">Installments</th>
            <th className="py-1.5 pr-4 font-medium">Status</th>
            <th className="py-1.5 font-medium">Ends / Completed</th>
          </tr>
        </thead>
        <tbody>
          {props.loans.map((loan) => (
            <tr key={loan._id} className="border-t">
              <td className="py-2 pr-4">{formatSalaryDate(loan.loanDate)}</td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {formatMoney(loan.totalLoan)}
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {formatMoney(loan.monthlyInstallment)}
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {formatMoney(loan.loanPaid)}
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {formatMoney(loan.remainingAmount)}
              </td>
              <td className="py-2 pr-4">
                {loan.installmentsPaid} paid / {loan.installmentsLeft} left
              </td>
              <td className="py-2 pr-4">
                <LoanStatusBadge status={loan.status} />
              </td>
              <td className="py-2">
                {loan.status === "completed"
                  ? "Completed in " + formatLoanMonth(loan.completedMonth)
                  : "Ends " + formatLoanMonth(loan.expectedEnd)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Every employee who took a loan, one row each. A row opens (accordion) into
// all of the loans of that employee.
export function LoanHistoryTable(props: {
  data: EmployeeLoanGroup[];
  isLoading: boolean;
  isFetching?: boolean;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [searchText, setSearchText] = useState("");
  // The employee whose loans are open. Only one row is open at a time.
  const [openRowKey, setOpenRowKey] = useState<string | null>(null);

  // A removed employee has no id, so the row falls back to its first loan.
  function rowKey(group: EmployeeLoanGroup): string {
    if (group.employee) {
      return group.employee._id;
    }

    return group.loans[0]._id;
  }

  function toggleRow(group: EmployeeLoanGroup) {
    const key = rowKey(group);

    if (openRowKey === key) {
      setOpenRowKey(null);
    } else {
      setOpenRowKey(key);
    }
  }

  const columns: ColumnDef<EmployeeLoanGroup>[] = [
    {
      id: "expander",
      header: "",
      enableHiding: false,
      enableSorting: false,
      size: 32,
      cell: ({ row }) => (
        <ChevronRight
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            openRowKey === rowKey(row.original) && "rotate-90 text-foreground"
          )}
        />
      ),
    },
    {
      id: "employeeName",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Employee" />
      ),
      accessorFn: (group) => (group.employee ? group.employee.name : ""),
      cell: ({ row }) => (
        <div className="max-w-64">
          <EmployeeAvatar
            name={row.original.employee?.name || "Employee removed"}
            photo={row.original.employee?.photo || ""}
            subtitle={row.original.employee?.designation || ""}
            size="sm"
          />
        </div>
      ),
    },
    {
      id: "loanCount",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Loans" />
      ),
      accessorFn: (group) => group.loans.length,
      cell: ({ row }) => (
        <span>
          {row.original.loans.length} ({row.original.activeLoans} running,{" "}
          {row.original.completedLoans} completed)
        </span>
      ),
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
      accessorKey: "loanPaid",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Paid" />
      ),
      size: 130,
      cell: ({ row }) => <Money amount={row.original.loanPaid} />,
    },
    {
      accessorKey: "remainingAmount",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Remaining" />
      ),
      size: 130,
      cell: ({ row }) => <Money amount={row.original.remainingAmount} />,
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
        emptyTitle="No loan found"
        emptyDescription="A loan shows here after you apply it from the Apply Loan page."
        onRowClick={toggleRow}
        isRowExpanded={(group) => rowKey(group) === openRowKey}
        renderExpanded={(group) => <EmployeeLoanList loans={group.loans} />}
      />

      <DataTablePagination table={table} itemName="Loan" itemNamePlural="Loans" />
    </div>
  );
}

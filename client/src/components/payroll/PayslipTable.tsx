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
  RowSelectionState,
} from "@tanstack/react-table";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { DataTableShell } from "@/components/table/DataTableShell";
import { DataTableToolbar } from "@/components/table/DataTableToolbar";
import { DataTableViewOptions } from "@/components/table/DataTableViewOptions";
import { DataTablePagination } from "@/components/table/DataTablePagination";
import { DataTableColumnHeader } from "@/components/table/DataTableColumnHeader";
import { DataTableRowActions } from "@/components/table/DataTableRowActions";
import { isOneOf, countValues } from "@/components/table/facets";
import { EmployeeAvatar } from "@/components/common/EmployeeAvatar";
import { PayslipStatusBadge } from "@/components/payroll/PayslipStatusBadge";
import { formatMoney } from "@/types/salary.types";
import { PAYSLIP_STATUS_OPTIONS } from "@/types/payroll.types";
import type { Payslip } from "@/types/payroll.types";

// An amount lined up on the right, so a column of money reads at a glance.
function Money(props: { amount: number; className?: string }) {
  return (
    <span className={"block text-right tabular-nums " + (props.className || "")}>
      {formatMoney(props.amount)}
    </span>
  );
}

// The allowed actions come from the permissions of the logged in person.
// The server checks the same permissions again.
interface PayslipTableProps {
  data: Payslip[];
  isLoading: boolean;
  isFetching?: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onView: (payslip: Payslip) => void;
  onEdit: (payslip: Payslip) => void;
  onMarkPaid: (payslip: Payslip) => void;
  onMarkManyPaid: (payslips: Payslip[]) => void;
  onDelete: (payslip: Payslip) => void;
}

export function PayslipTable(props: PayslipTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [searchText, setSearchText] = useState("");
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Only a draft payslip can be paid, so only drafts get a tick box.
  const selectColumn: ColumnDef<Payslip> = {
    id: "select",
    enableHiding: false,
    enableSorting: false,
    size: 36,
    // The header box ticks or unticks every draft payslip that matches the filters.
    header: ({ table }) => (
      <input
        type="checkbox"
        aria-label="Select all draft payslips"
        className="h-4 w-4 cursor-pointer accent-primary"
        checked={table.getIsAllRowsSelected()}
        ref={(box) => {
          if (box) {
            box.indeterminate =
              !table.getIsAllRowsSelected() && table.getIsSomeRowsSelected();
          }
        }}
        onChange={table.getToggleAllRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) =>
      row.getCanSelect() ? (
        <input
          type="checkbox"
          aria-label={"Select " + (row.original.employee?.name || "payslip")}
          className="h-4 w-4 cursor-pointer accent-primary"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
        />
      ) : null,
  };

  const columns: ColumnDef<Payslip>[] = [
    ...(props.canEdit ? [selectColumn] : []),
    {
      id: "employee",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Employee" />
      ),
      accessorFn: (payslip) => payslip.employee?.name || "",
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
      accessorKey: "grossSalary",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Gross" />
      ),
      size: 120,
      cell: ({ row }) => <Money amount={row.original.grossSalary} />,
    },
    {
      id: "extras",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Eid bonus" />
      ),
      // Paid on top of the gross salary.
      accessorFn: (payslip) => payslip.eidBonus,
      size: 130,
      cell: ({ row }) => (
        <Money amount={row.original.eidBonus} />
      ),
    },
    {
      id: "medicalClaim",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Medical" />
      ),
      // Approved medical claims of the month, paid back with the salary.
      accessorFn: (payslip) => payslip.medicalClaim || 0,
      size: 120,
      cell: ({ row }) => <Money amount={row.original.medicalClaim || 0} />,
    },
    {
      accessorKey: "lateDays",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Late" />
      ),
      size: 110,
      cell: ({ row }) => {
        const payslip = row.original;

        return (
          <div className="text-right text-sm tabular-nums">
            <p>{payslip.lateDays} days</p>
            <p className="text-xs text-muted-foreground">
              {payslip.lateDayOffs > 0
                ? "- " + payslip.lateDayOffs + " day off"
                : "no cut"}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "halfDays",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Half days" />
      ),
      size: 120,
      cell: ({ row }) => {
        const payslip = row.original;
        let note = "none";

        if (payslip.halfDays > 0) {
          note = payslip.leaveDaysTaken + " from leave";

          if (payslip.unpaidHalfDayDays > 0) {
            note = note + ", " + payslip.unpaidHalfDayDays + " unpaid";
          }
        }

        return (
          <div className="text-right text-sm tabular-nums">
            <p>{payslip.halfDays}</p>
            <p className="text-xs text-muted-foreground">{note}</p>
          </div>
        );
      },
    },
    {
      accessorKey: "totalDeductions",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Deductions" />
      ),
      size: 120,
      cell: ({ row }) => (
        <Money amount={row.original.totalDeductions} className="text-destructive" />
      ),
    },
    {
      accessorKey: "netSalary",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Net" />
      ),
      size: 120,
      cell: ({ row }) => (
        <Money amount={row.original.netSalary} className="font-semibold" />
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      filterFn: isOneOf,
      size: 90,
      cell: ({ row }) => <PayslipStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      enableHiding: false,
      size: 48,
      cell: ({ row }) => {
        const isDraft = row.original.status === "draft";

        return (
          <DataTableRowActions>
            <DropdownMenuItem onClick={() => props.onView(row.original)}>
              View payslip
            </DropdownMenuItem>
            {props.canEdit && isDraft ? (
              <DropdownMenuItem onClick={() => props.onEdit(row.original)}>
                Edit deductions
              </DropdownMenuItem>
            ) : null}
            {props.canEdit && isDraft ? (
              <DropdownMenuItem onClick={() => props.onMarkPaid(row.original)}>
                Mark as paid
              </DropdownMenuItem>
            ) : null}
            {props.canDelete && isDraft ? (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => props.onDelete(row.original)}
              >
                Delete
              </DropdownMenuItem>
            ) : null}
          </DataTableRowActions>
        );
      },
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
      rowSelection: rowSelection,
    },
    getRowId: (payslip) => payslip._id,
    enableRowSelection: (row) => props.canEdit && row.original.status === "draft",
    onRowSelectionChange: setRowSelection,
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

  function ticked(columnId: string) {
    return (table.getColumn(columnId)?.getFilterValue() as string[]) || [];
  }

  function setTicked(columnId: string, next: string[]) {
    table
      .getColumn(columnId)
      ?.setFilterValue(next.length === 0 ? undefined : next);
  }

  // The ticked payslips. Rows hidden by a filter are left out, so the button
  // never pays something the person cannot see.
  const selectedPayslips = table
    .getFilteredRowModel()
    .rows.filter((row) => row.getIsSelected())
    .map((row) => row.original);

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
        filterGroups={[
          {
            id: "status",
            title: "Status",
            options: PAYSLIP_STATUS_OPTIONS,
            counts: countValues(props.data, (payslip) => payslip.status),
            selected: ticked("status"),
            onChange: (next) => setTicked("status", next),
          },
        ]}
        right={<DataTableViewOptions table={table} />}
      />

      {selectedPayslips.length > 0 ? (
        <div className="flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2">
          <p className="text-sm">{selectedPayslips.length} selected</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setRowSelection({})}>
              Clear
            </Button>
            <Button
              size="sm"
              onClick={() => {
                props.onMarkManyPaid(selectedPayslips);
                setRowSelection({});
              }}
            >
              Mark as paid
            </Button>
          </div>
        </div>
      ) : null}

      <DataTableShell
        table={table}
        isLoading={props.isLoading}
        isFetching={props.isFetching}
        emptyIcon={<ReceiptText className="h-5 w-5" />}
        emptyTitle="No payslip for this month"
        emptyDescription="Press 'Generate payroll' to make the payslips of this month."
      />

      <DataTablePagination table={table} itemName="Payslip" itemNamePlural="Payslips" />
    </div>
  );
}

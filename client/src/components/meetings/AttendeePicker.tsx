import { useState } from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar } from "@/components/common/Avatar";
import { PersonInline } from "@/components/common/PersonInline";
import { cn } from "@/lib/utils";
import type { AssignableEmployee } from "@/types/meeting.types";

// The name used for people who have no department.
const NO_DEPARTMENT = "No department";

// One block of the list: a department name and the people inside it.
interface DepartmentGroup {
  name: string;
  employees: AssignableEmployee[];
}

function getDepartmentName(employee: AssignableEmployee): string {
  if (employee.department && employee.department.name) {
    return employee.department.name;
  }
  return NO_DEPARTMENT;
}

// The picker the organizer uses to invite people.
//
// It starts as a closed select-like button. Clicking it opens a panel with:
// - a search box,
// - department chips to filter ("All" shows everybody),
// - the employees grouped under their department name.
// The invited people also show as small chips under the button, so they can
// be removed without opening the panel again.
export function AttendeePicker(props: {
  employees: AssignableEmployee[];
  selected: string[];
  onChange: (next: string[]) => void;
  isLoading: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  // "all" or the name of one department.
  const [departmentFilter, setDepartmentFilter] = useState("all");

  // Add the employee if they are not chosen yet, remove them if they are.
  function toggle(employeeId: string) {
    if (props.selected.includes(employeeId)) {
      props.onChange(props.selected.filter((id) => id !== employeeId));
    } else {
      props.onChange([...props.selected, employeeId]);
    }
  }

  // Invite everybody in a group, or remove the whole group if all are in.
  function toggleGroup(group: DepartmentGroup) {
    const groupIds = group.employees.map((employee) => employee._id);
    const allChosen = groupIds.every((id) => props.selected.includes(id));

    if (allChosen) {
      props.onChange(props.selected.filter((id) => !groupIds.includes(id)));
      return;
    }

    // Add only the people who are not chosen yet, so nobody is added twice.
    const missingIds = groupIds.filter((id) => !props.selected.includes(id));
    props.onChange([...props.selected, ...missingIds]);
  }

  // Step 1: find every department name, for the filter chips.
  const departmentNames: string[] = [];
  for (const employee of props.employees) {
    const name = getDepartmentName(employee);
    if (!departmentNames.includes(name)) {
      departmentNames.push(name);
    }
  }
  departmentNames.sort();

  // Step 2: keep the employees that match the search and the department chip.
  const text = search.trim().toLowerCase();
  const visibleEmployees = props.employees.filter((employee) => {
    if (departmentFilter !== "all" && getDepartmentName(employee) !== departmentFilter) {
      return false;
    }
    if (text === "") {
      return true;
    }
    const haystack =
      employee.name + " " + employee.email + " " + (employee.designation || "");
    return haystack.toLowerCase().includes(text);
  });

  // Step 3: put those employees into one group per department.
  const groups: DepartmentGroup[] = [];
  for (const employee of visibleEmployees) {
    const name = getDepartmentName(employee);
    let group = groups.find((item) => item.name === name);
    if (!group) {
      group = { name: name, employees: [] };
      groups.push(group);
    }
    group.employees.push(employee);
  }
  groups.sort((a, b) => a.name.localeCompare(b.name));

  // The people already invited, for the chips under the button.
  const chosenEmployees = props.employees.filter((employee) =>
    props.selected.includes(employee._id)
  );

  return (
    <div className="flex flex-col gap-2">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full justify-between px-3 font-normal"
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              {props.selected.length === 0 ? (
                "Select people to invite"
              ) : (
                <span className="font-medium text-foreground">
                  {props.selected.length} invited
                </span>
              )}
            </span>
            <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
          </Button>
        </PopoverTrigger>

        {/* withPortal={false} keeps the panel inside the dialog so the mouse wheel works. */}
        <PopoverContent
          withPortal={false}
          align="start"
          className="w-(--radix-popover-trigger-width) overflow-hidden rounded-xl p-0 shadow-xl"
        >
          {/* --- Search --- */}
          <div className="relative border-b">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Search employees..."
              className="h-11 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {/* --- Department chips --- */}
          <div className="flex gap-1.5 overflow-x-auto border-b px-3 py-2">
            <DepartmentChip
              label="All"
              isActive={departmentFilter === "all"}
              onClick={() => setDepartmentFilter("all")}
            />
            {departmentNames.map((name) => (
              <DepartmentChip
                key={name}
                label={name}
                isActive={departmentFilter === name}
                onClick={() => setDepartmentFilter(name)}
              />
            ))}
          </div>

          {/* --- Employees grouped by department --- */}
          <div className="max-h-64 overflow-y-auto">
            {props.isLoading ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Loading employees...
              </p>
            ) : groups.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No employee found.
              </p>
            ) : (
              groups.map((group) => {
                const chosenInGroup = group.employees.filter((employee) =>
                  props.selected.includes(employee._id)
                ).length;
                const allChosen = chosenInGroup === group.employees.length;

                return (
                  <div key={group.name}>
                    {/* The department title stays at the top while its people scroll. */}
                    <div className="sticky top-0 z-10 flex items-center justify-between bg-muted/90 px-3 py-1.5 backdrop-blur">
                      <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        {group.name}
                        <span className="ml-1.5 font-normal">
                          {chosenInGroup}/{group.employees.length}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleGroup(group)}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {allChosen ? "Clear" : "Select all"}
                      </button>
                    </div>

                    {group.employees.map((employee) => {
                      const isChosen = props.selected.includes(employee._id);

                      return (
                        <button
                          key={employee._id}
                          type="button"
                          onClick={() => toggle(employee._id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-accent",
                            isChosen && "bg-primary/10"
                          )}
                        >
                          <PersonInline
                            name={employee.name}
                            photo={employee.photo}
                            note={employee.designation}
                          />

                          <span
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                              isChosen
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/30"
                            )}
                          >
                            {isChosen ? <Check className="h-3.5 w-3.5" /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>

          {/* --- Footer --- */}
          <div className="flex items-center justify-between border-t px-3 py-2">
            <span className="text-xs text-muted-foreground">
              {props.selected.length} invited
            </span>
            <Button type="button" size="sm" onClick={() => setIsOpen(false)}>
              Done
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {/* --- The invited people, removable --- */}
      {chosenEmployees.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {chosenEmployees.map((employee) => (
            <span
              key={employee._id}
              className="flex items-center gap-1.5 rounded-full border bg-muted/50 py-0.5 pr-1 pl-0.5 text-xs"
            >
              <Avatar name={employee.name} photo={employee.photo} size="sm" />
              {employee.name}
              <button
                type="button"
                aria-label={"Remove " + employee.name}
                onClick={() => toggle(employee._id)}
                className="flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// One round filter button in the department row.
function DepartmentChip(props: {
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        "shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        props.isActive
          ? "border-primary bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      {props.label}
    </button>
  );
}

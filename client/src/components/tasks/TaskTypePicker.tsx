import { useRef, useState } from "react";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TaskTypeIcon } from "@/components/tasks/TaskTypeIcon";
import { cn } from "@/lib/utils";
import type { TaskTypeInfo } from "@/types/task.types";

// The "Task type" field of the task form: a box that opens a small panel with
// a search line on top and the types of the organization below it.
//
// It follows the AssigneePicker (a Popover drawn inside the dialog), because
// the normal Select of the UI kit cannot hold a search box.
//
// When the typed text matches no type, the panel offers to add it, and
// onAddNew opens the "add task type" window with that text already written.
export function TaskTypePicker(props: {
  types: TaskTypeInfo[];
  // The id of the chosen type, empty string for "no type".
  value: string;
  onChange: (typeId: string) => void;
  onAddNew: (name: string) => void;
  isLoading: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // The dialog this field lives in. The panel is drawn inside it and must
  // stay inside it, so it flips upwards when there is no room below.
  const [dialog, setDialog] = useState<HTMLElement | null>(null);

  function onOpenChange(nextIsOpen: boolean) {
    setIsOpen(nextIsOpen);
    setSearch("");

    if (nextIsOpen) {
      setDialog(
        triggerRef.current?.closest<HTMLElement>("[data-slot=dialog-content]") ||
          null
      );
    }
  }

  const chosenType = props.types.find((type) => type._id === props.value);

  const text = search.trim().toLowerCase();
  const visible = props.types.filter((type) => {
    if (text === "") {
      return true;
    }
    return type.name.toLowerCase().includes(text);
  });

  // Offer "add" only when the typed text is new: no type has exactly this name.
  const typedName = search.trim();
  const nameExists = props.types.some(
    (type) => type.name.toLowerCase() === typedName.toLowerCase()
  );
  const canOfferAdd = typedName !== "" && !nameExists;

  function choose(typeId: string) {
    props.onChange(typeId);
    setIsOpen(false);
  }

  function addNew() {
    setIsOpen(false);
    props.onAddNew(typedName);
  }

  // Enter picks the first match, or starts "add" when nothing matches.
  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") {
      return;
    }
    // The picker lives inside the task form, so Enter must not send it.
    event.preventDefault();

    if (visible.length > 0) {
      choose(visible[0]._id);
    } else if (canOfferAdd) {
      addNew();
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50"
        >
          {chosenType ? (
            <span className="flex min-w-0 items-center gap-2">
              <TaskTypeIcon icon={chosenType.icon} color={chosenType.color} />
              <span className="truncate">{chosenType.name}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">No type</span>
          )}
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        // Drawn inside the dialog so the mouse wheel can scroll the list.
        withPortal={false}
        collisionBoundary={dialog ? [dialog] : []}
        collisionPadding={8}
        className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) flex-col p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchInputRef.current?.focus();
        }}
      >
        <div className="shrink-0 border-b p-2">
          <div className="relative">
            <Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search task type..."
              className="h-8 pl-8"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
          </div>
        </div>

        <div className="max-h-60 min-h-0 flex-1 overflow-y-auto p-1">
          {props.isLoading ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              Loading task types...
            </p>
          ) : (
            <>
              {/* "No type" is always the first line (hidden while searching). */}
              {text === "" ? (
                <button
                  type="button"
                  onClick={() => choose("")}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent",
                    props.value === "" && "bg-accent"
                  )}
                >
                  <span className="flex-1">No type</span>
                  {props.value === "" ? (
                    <Check className="h-4 w-4 shrink-0 text-primary" />
                  ) : null}
                </button>
              ) : null}

              {visible.map((type) => {
                const isChosen = type._id === props.value;
                return (
                  <button
                    key={type._id}
                    type="button"
                    onClick={() => choose(type._id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent",
                      isChosen && "bg-accent"
                    )}
                  >
                    <TaskTypeIcon icon={type.icon} color={type.color} />
                    <span className="flex-1 truncate">{type.name}</span>
                    {isChosen ? (
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                    ) : null}
                  </button>
                );
              })}

              {visible.length === 0 && !canOfferAdd ? (
                <p className="p-4 text-center text-sm text-muted-foreground">
                  No task type yet. Use the + button to add one.
                </p>
              ) : null}

              {canOfferAdd ? (
                <button
                  type="button"
                  onClick={addNew}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-primary hover:bg-accent"
                >
                  <Plus className="h-4 w-4" />
                  <span className="truncate">Add "{typedName}"</span>
                </button>
              ) : null}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

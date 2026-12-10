import { useState } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateTaskType, useDeleteTaskType } from "@/hooks/useTaskTypes";
import { TASK_TYPE_ICONS, TASK_TYPE_SWATCHES } from "@/lib/taskTypeIcons";
import { TaskTypeIcon } from "@/components/tasks/TaskTypeIcon";
import { cn } from "@/lib/utils";
import type { TaskTypeInfo } from "@/types/task.types";

// The small window behind the "+" next to the task type dropdown. A new type
// is made here (a name, an icon and a colour) and the types that already
// exist are listed under it, each with a delete button.
//
// onCreated gives the new type's id back to the task form, so the form can
// select it at once. initialName lets the dropdown start this window with
// the text the user had typed in its search box.
function TaskTypeDialogBody(props: {
  types: TaskTypeInfo[];
  initialName: string;
  onCreated: (id: string) => void;
}) {
  const createType = useCreateTaskType();
  const deleteType = useDeleteTaskType();

  const [name, setName] = useState(props.initialName);
  const [icon, setIcon] = useState("clipboard");
  const [color, setColor] = useState(TASK_TYPE_SWATCHES[0]);
  const [iconSearch, setIconSearch] = useState("");
  const [error, setError] = useState("");

  // The icon search looks at the name and at the extra words of every icon.
  const searchText = iconSearch.trim().toLowerCase();
  const visibleIcons = TASK_TYPE_ICONS.filter((item) => {
    if (searchText === "") {
      return true;
    }
    return (item.label + " " + item.words).toLowerCase().includes(searchText);
  });

  const chosenIcon = TASK_TYPE_ICONS.find((item) => item.key === icon);

  function handleAdd() {
    const trimmedName = name.trim();
    if (trimmedName === "") {
      setError("Please write a name for the task type");
      return;
    }
    setError("");

    createType.mutate(
      { name: trimmedName, icon: icon, color: color },
      {
        onSuccess: (result) => {
          setName("");
          if (result?.data?._id) {
            props.onCreated(String(result.data._id));
          }
        },
      }
    );
  }

  return (
      <>
        <DialogHeader>
          <DialogTitle>Task types</DialogTitle>
          <DialogDescription>
            Add a kind of work with its own icon, for example "Bug fix" or
            "Client follow-up".
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-type-name">Name</Label>
            <Input
              id="task-type-name"
              placeholder="Bug fix"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                // Enter adds the type. It must not submit the task form that
                // sits behind this window.
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAdd();
                }
              }}
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Icon</Label>
              <span className="text-xs text-muted-foreground">
                {chosenIcon ? chosenIcon.label : ""}
              </span>
            </div>

            <div className="relative">
              <Search className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search icons: finance, code, sales..."
                className="h-8 pl-8"
                value={iconSearch}
                onChange={(event) => setIconSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                  }
                }}
              />
            </div>

            <div className="max-h-44 overflow-y-auto rounded-md border p-2">
              {visibleIcons.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No icon matches this search.
                </p>
              ) : (
                <div className="grid grid-cols-8 gap-1.5">
                  {visibleIcons.map((item) => {
                    const Icon = item.icon;
                    const isChosen = item.key === icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        title={item.label}
                        onClick={() => setIcon(item.key)}
                        className={cn(
                          "flex h-9 w-full items-center justify-center rounded-md border transition-colors",
                          isChosen
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-transparent text-muted-foreground hover:bg-muted"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Colour</Label>
            <div className="flex items-center gap-2">
              {TASK_TYPE_SWATCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={"Colour " + item}
                  onClick={() => setColor(item)}
                  className={cn(
                    "h-6 w-6 rounded-full border-2",
                    item === color ? "border-foreground" : "border-transparent"
                  )}
                  style={{ backgroundColor: item }}
                />
              ))}
              {/* A preview of what the type will look like. */}
              <span className="ml-auto flex items-center gap-2 text-sm">
                <TaskTypeIcon icon={icon} color={color} size="md" />
                <span className="max-w-32 truncate">{name.trim() || "Preview"}</span>
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={handleAdd} disabled={createType.isPending}>
              {createType.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Add task type
            </Button>
          </div>

          {/* The types that exist already. */}
          {props.types.length > 0 ? (
            <div className="flex flex-col gap-1 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">
                Existing types
              </p>
              <div className="max-h-36 overflow-y-auto">
                {props.types.map((type) => (
                  <div
                    key={type._id}
                    className="flex items-center gap-2 rounded-md px-1 py-1"
                  >
                    <TaskTypeIcon icon={type.icon} color={type.color} size="md" />
                    <span className="flex-1 truncate text-sm">{type.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Delete"
                      disabled={deleteType.isPending}
                      onClick={() => deleteType.mutate(type._id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </>
  );
}

// The window itself. The body is only mounted while the window is open, so
// every time it opens the form starts clean, with the typed name in place.
export function TaskTypeDialog(props: {
  isOpen: boolean;
  types: TaskTypeInfo[];
  initialName: string;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-lg">
        <TaskTypeDialogBody
          types={props.types}
          initialName={props.initialName}
          onCreated={props.onCreated}
        />
      </DialogContent>
    </Dialog>
  );
}

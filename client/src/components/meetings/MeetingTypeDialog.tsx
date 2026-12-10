import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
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
import {
  useCreateMeetingType,
  useDeleteMeetingType,
} from "@/hooks/useMeetingTypes";
import {
  MEETING_TYPE_ICONS,
  MEETING_TYPE_SWATCHES,
} from "@/lib/meetingTypeIcons";
import { MeetingTypeIcon } from "./MeetingTypeIcon";
import type { MeetingCategory } from "@/types/meeting.types";

// The small window behind the "+" next to the meeting type dropdown. A new
// type is made here (a name, an icon and a colour) and the types that already
// exist are listed under it, each with a delete button.
//
// onCreated gives the new type's id back to the meeting form, so the form can
// select it at once.
export function MeetingTypeDialog(props: {
  isOpen: boolean;
  types: MeetingCategory[];
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const createType = useCreateMeetingType();
  const deleteType = useDeleteMeetingType();

  const [name, setName] = useState("");
  const [icon, setIcon] = useState("users");
  const [color, setColor] = useState(MEETING_TYPE_SWATCHES[0]);
  const [error, setError] = useState("");

  function handleAdd() {
    const trimmedName = name.trim();
    if (trimmedName === "") {
      setError("Please write a name for the meeting type");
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
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Meeting types</DialogTitle>
          <DialogDescription>
            Add a kind of meeting with its own icon, for example "Client call"
            or "Weekly standup".
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="meeting-type-name">Name</Label>
            <Input
              id="meeting-type-name"
              placeholder="Client call"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                // Enter adds the type. It must not submit the meeting form
                // that sits behind this window.
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAdd();
                }
              }}
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Icon</Label>
            <div className="grid grid-cols-10 gap-1.5">
              {MEETING_TYPE_ICONS.map((item) => {
                const Icon = item.icon;
                const isChosen = item.key === icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={item.label}
                    onClick={() => setIcon(item.key)}
                    className={
                      "flex h-8 w-8 items-center justify-center rounded-md border transition-colors " +
                      (isChosen
                        ? "border-primary bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted")
                    }
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Colour</Label>
            <div className="flex gap-2">
              {MEETING_TYPE_SWATCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={"Colour " + item}
                  onClick={() => setColor(item)}
                  className={
                    "h-6 w-6 rounded-full border-2 " +
                    (item === color ? "border-foreground" : "border-transparent")
                  }
                  style={{ backgroundColor: item }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={handleAdd} disabled={createType.isPending}>
              {createType.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Add meeting type
            </Button>
          </div>

          {/* The types that exist already. */}
          {props.types.length > 0 ? (
            <div className="flex flex-col gap-1 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">
                Existing types
              </p>
              {props.types.map((type) => (
                <div
                  key={type._id}
                  className="flex items-center gap-2 rounded-md px-1 py-1"
                >
                  <MeetingTypeIcon icon={type.icon} color={type.color} size="md" />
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
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

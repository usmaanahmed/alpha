import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, X, ExternalLink, Clock4 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/common/Avatar";
import { useReviewLeaveRequest } from "@/hooks/useLeaves";
import { LEAVE_STATUS_LOOK } from "@/lib/leaveStatus";
import {
  getStatusLabel,
  getPriorityLabel,
  getAssigneeName,
  isRequest,
} from "@/types/task.types";
import { getMeetingStatusLabel, getMeetingTypeLabel } from "@/types/meeting.types";
import {
  getChequeStatusLabel,
  getChequeTypeLabel,
  getPartyTypeLabel,
  formatMoney,
} from "@/types/cheque.types";
import { activityNeedsAction } from "./activityFeed";
import type { ActivityItem } from "./activityFeed";

// One line of the details card: a small grey label and its value.
interface DetailRow {
  label: string;
  value: string;
}

// "2026-07-30T09:15:00.000Z" -> "30 Jul 2026". Empty text when there is no date.
function formatDay(value: string | null | undefined) {
  if (!value) {
    return "";
  }
  return new Date(value).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// The same with the hour: "30 Jul 2026, 09:15".
function formatMoment(value: string | null | undefined) {
  if (!value) {
    return "";
  }
  return new Date(value).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Which details to show for the record behind the event. Every kind of record
// has its own list. Rows with an empty value are dropped at the end, so a
// missing description never leaves a blank line.
function getDetailRows(item: ActivityItem): DetailRow[] {
  const record = item.record;
  let rows: DetailRow[] = [];

  if (record.kind === "employee") {
    const employee = record.data;
    rows = [
      { label: "Name", value: employee.name },
      { label: "Designation", value: employee.designation },
      { label: "Department", value: employee.department ? employee.department.name : "" },
      { label: "Role", value: employee.role ? employee.role.name : "" },
      { label: "Email", value: employee.email },
      { label: "Phone", value: employee.phone },
      { label: "Joined", value: formatDay(employee.joiningDate || employee.createdAt) },
      { label: "Left", value: formatDay(employee.exitDate) },
      { label: "Reason for leaving", value: employee.exitReason },
    ];
  }

  if (record.kind === "department") {
    rows = [
      { label: "Department", value: record.data.name },
      { label: "Description", value: record.data.description },
      { label: "Status", value: record.data.status },
      { label: "Created", value: formatMoment(record.data.createdAt) },
    ];
  }

  if (record.kind === "team") {
    const team = record.data;
    rows = [
      { label: "Team", value: team.name },
      { label: "Description", value: team.description },
      { label: "Team lead", value: team.teamLead ? team.teamLead.name : "" },
      { label: "Members", value: String(team.members ? team.members.length : 0) },
      { label: "Created", value: formatMoment(team.createdAt) },
    ];
  }

  if (record.kind === "task") {
    const task = record.data;
    const hasReceiver = task.assignedTo !== null || task.assignedToOrganization === true;
    rows = [
      { label: isRequest(task) ? "Request" : "Task", value: task.title },
      { label: "Description", value: task.description },
      { label: "Status", value: getStatusLabel(task.status) },
      { label: "Priority", value: getPriorityLabel(task.priority) },
      { label: "Assigned to", value: hasReceiver ? getAssigneeName(task) : "Not assigned yet" },
      { label: "Department", value: task.department ? task.department.name : "" },
      { label: "Start date", value: formatDay(task.startDate) },
      { label: "Due date", value: formatDay(task.dueDate) },
      { label: "Completed", value: formatMoment(task.completedAt) },
    ];
  }

  if (record.kind === "meeting") {
    const meeting = record.data;
    rows = [
      { label: "Meeting", value: meeting.title },
      { label: "Agenda", value: meeting.agenda },
      { label: "Status", value: getMeetingStatusLabel(meeting.status) },
      { label: "Format", value: getMeetingTypeLabel(meeting.meetingType) },
      { label: "Starts", value: formatMoment(meeting.startAt) },
      { label: "Duration", value: meeting.durationMinutes + " minutes" },
      { label: "Location", value: meeting.location },
      { label: "Invited", value: String(meeting.attendees ? meeting.attendees.length : 0) },
    ];
  }

  if (record.kind === "cheque") {
    const cheque = record.data;
    rows = [
      { label: "Cheque number", value: "#" + cheque.chequeNumber },
      { label: "Amount", value: formatMoney(cheque.amount) },
      { label: "Status", value: getChequeStatusLabel(cheque.status) },
      { label: "Type", value: getChequeTypeLabel(cheque.type) },
      { label: "Party", value: cheque.partyName + " (" + getPartyTypeLabel(cheque.partyType) + ")" },
      { label: "Bank", value: cheque.bank },
      { label: "Cheque date", value: formatDay(cheque.chequeDate) },
      { label: "Due date", value: formatDay(cheque.dueDate) },
      { label: "Note", value: cheque.description },
    ];
  }

  if (record.kind === "leave") {
    const leave = record.data;
    rows = [
      { label: "Employee", value: leave.employee.name },
      { label: "Department", value: leave.department ? leave.department.name : "" },
      { label: "Leave type", value: leave.leaveType.name },
      { label: "From", value: formatDay(leave.fromDate) },
      { label: "To", value: formatDay(leave.toDate) },
      { label: "Days", value: String(leave.totalDays) },
      { label: "Reason", value: leave.reason },
      { label: "Answer note", value: leave.reviewRemarks },
    ];
  }

  return rows.filter((row) => row.value !== "");
}

// The status word shown as a pill under the title. Only leaves have one here.
function getStatusText(item: ActivityItem) {
  if (item.record.kind === "leave") {
    return LEAVE_STATUS_LOOK[item.record.data.status].label;
  }
  return "";
}

// The dialog that opens when a row of the Recent Activity is clicked.
//
// Every event gets a nice read-only card with all its details. An event that
// waits for an answer (a pending leave this user may review) also gets the
// Approve and Reject buttons, so it can be answered without leaving the
// dashboard.
export function ActivityDetailDialog(props: {
  item: ActivityItem | null;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const reviewLeave = useReviewLeaveRequest();

  // The note the approver writes with the answer.
  const [remarks, setRemarks] = useState("");
  const [remarksError, setRemarksError] = useState("");

  // Closing the dialog also empties the note, so the next event starts clean.
  function closeDialog() {
    setRemarks("");
    setRemarksError("");
    props.onClose();
  }

  const item = props.item;
  const needsAction = item ? activityNeedsAction(item) : false;

  // Send the answer. The days are not sent: left out, the server approves
  // every day of the request, which is what a quick answer means.
  function answerLeave(answer: "approved" | "rejected") {
    if (!item || item.record.kind !== "leave") {
      return;
    }

    // A refusal without a reason is unfair to the employee.
    if (answer === "rejected" && remarks.trim() === "") {
      setRemarksError("Please write why the leave is rejected.");
      return;
    }

    reviewLeave.mutate(
      {
        id: item.record.data._id,
        values: {
          status: answer,
          reviewRemarks: remarks.trim(),
          excludeWeekends: item.record.data.excludeWeekends,
        },
      },
      {
        onSuccess: () => closeDialog(),
      }
    );
  }

  function openModule() {
    if (item) {
      closeDialog();
      navigate(item.to);
    }
  }

  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) {
          closeDialog();
        }
      }}
    >
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        {item ? (
          <>
            {/* --- The coloured top of the dialog --- */}
            <div
              className="relative px-5 pb-5 pt-6 sm:px-6"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, " + item.color + "26, transparent 75%)",
              }}
            >
              <DialogHeader className="gap-3">
                <div className="flex items-center gap-3.5 pr-6">
                  <span className="relative shrink-0">
                    <Avatar
                      name={item.actorName}
                      photo={item.actorPhoto}
                      size="md"
                      className="h-12 w-12 text-base ring-4 ring-background"
                    />
                    <span
                      className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full text-white ring-2 ring-background"
                      style={{ backgroundColor: item.color }}
                    >
                      <item.icon className="h-3 w-3" />
                    </span>
                  </span>

                  <div className="min-w-0">
                    <DialogTitle className="text-base leading-snug">
                      {item.actorName}{" "}
                      <span className="font-normal text-muted-foreground">
                        {item.action}
                      </span>{" "}
                      {item.subject}
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-xs">
                      {formatMoment(item.at)}
                    </DialogDescription>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {getStatusText(item) ? (
                    <span
                      className={
                        "rounded-full px-2.5 py-0.5 text-xs font-medium " +
                        (item.record.kind === "leave"
                          ? LEAVE_STATUS_LOOK[item.record.data.status].soft
                          : "")
                      }
                    >
                      {getStatusText(item)}
                    </span>
                  ) : null}

                  {needsAction ? (
                    <span className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                      <Clock4 className="h-3 w-3" />
                      Action required
                    </span>
                  ) : null}
                </div>
              </DialogHeader>
            </div>

            {/* --- The details --- */}
            <div className="max-h-[50dvh] overflow-y-auto px-5 py-4 sm:px-6">
              <dl className="divide-y divide-border/60">
                {getDetailRows(item).map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-4 py-2.5 text-sm"
                  >
                    <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
                    <dd className="min-w-0 text-right font-medium wrap-break-word">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* The note box, only for an event that waits for an answer. */}
              {needsAction ? (
                <div className="mt-4 space-y-1.5">
                  <label className="text-sm font-medium">
                    Remarks{" "}
                    <span className="font-normal text-muted-foreground">
                      (needed when rejecting)
                    </span>
                  </label>
                  <Textarea
                    value={remarks}
                    onChange={(event) => {
                      setRemarks(event.target.value);
                      setRemarksError("");
                    }}
                    placeholder="Write a short note for the employee…"
                    rows={3}
                  />
                  {remarksError ? (
                    <p className="text-xs text-destructive">{remarksError}</p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* --- The buttons --- */}
            <DialogFooter className="border-t bg-muted/30 px-5 py-3 sm:px-6">
              <Button type="button" variant="outline" onClick={openModule}>
                <ExternalLink className="h-4 w-4" />
                Open page
              </Button>

              {needsAction ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={reviewLeave.isPending}
                    onClick={() => answerLeave("rejected")}
                    className="border-red-500/40 text-red-600 hover:bg-red-500/10 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                    Reject
                  </Button>
                  <Button
                    type="button"
                    disabled={reviewLeave.isPending}
                    onClick={() => answerLeave("approved")}
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Check className="h-4 w-4" />
                    Approve
                  </Button>
                </>
              ) : null}
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

import type { MeetingGuest, MeetingIds, MeetingInput } from "./meeting.types.js";
import type { MeetingAttendee, MeetingDocument } from "./meeting.model.js";
import type { LoggedInEmployee } from "../../utils/currentUser.util.js";
import { Meeting } from "./meeting.model.js";
import { Employee } from "../employee/employee.model.js";
import { MeetingTypeModel } from "../meetingType/meetingType.model.js";

// The people of a meeting come with their department, so the dashboard can
// group the meetings by department.
const PERSON_WITH_DEPARTMENT = {
  select: "name email photo department",
  populate: { path: "department", select: "name" },
};

// Checks that a meeting type really belongs to this organization.
export async function findMeetingTypeOfOrganization(categoryId: string, organizationId: string) {
  return MeetingTypeModel.findOne({ _id: categoryId, organization: organizationId }).select("_id");
}

export async function findEmployees(uniqueIds: string[], organizationId: string) {
  return Employee.find({
    _id: { $in: uniqueIds },
    organization: organizationId,
    status: "active",
  }).select("_id");
}

export async function findOverlappingMeetings(query: Record<string, unknown>) {
  return Meeting.find(query)
    .populate<{ attendees: MeetingGuest[] }>("attendees.employee", "name")
    .sort({ startAt: 1 })
    .lean();
}

export async function findActiveEmployees(organizationId: string) {
  return Employee.find({
    organization: organizationId,
    status: "active",
  })
    .populate("department", "name")
    .populate("role", "name")
    .sort({ name: 1 })
    .lean();
}

export async function findMeetings(filter: Record<string, unknown>) {
  return Meeting.find(filter)
    .populate("category", "name icon color")
    .populate({ path: "organizedByEmployee", ...PERSON_WITH_DEPARTMENT })
    .populate<{ attendees: MeetingGuest[] }>({ path: "attendees.employee", ...PERSON_WITH_DEPARTMENT })
    .populate("statusHistory.byEmployee", "name email photo")
    .sort({ startAt: -1 })
    .lean();
}

export async function findMeeting(meeting: MeetingDocument) {
  return Meeting.findById(meeting._id)
    .populate("category", "name icon color")
    .populate({ path: "organizedByEmployee", ...PERSON_WITH_DEPARTMENT })
    .populate<{ attendees: MeetingGuest[] }>({ path: "attendees.employee", ...PERSON_WITH_DEPARTMENT })
    .populate("statusHistory.byEmployee", "name email photo")
    .lean();
}

export async function insertMeeting(
  organizationId: string,
  input: MeetingInput,
  startAt: Date,
  durationMinutes: number,
  endAt: Date,
  me: LoggedInEmployee | null,
  attendees: MeetingAttendee[],
) {
  return Meeting.create({
    organization: organizationId,
    title: input.title,
    agenda: input.agenda || "",
    startAt: startAt,
    durationMinutes: durationMinutes,
    endAt: endAt,
    location: input.location || "",
    meetingType: input.meetingType,
    category: input.category || null,
    meetingLink: input.meetingType === "online" ? input.meetingLink || "" : "",
    status: "scheduled",
    organizedByType: me ? "manager" : "organization",
    organizedByEmployee: me ? me.employee._id : null,
    attendees: attendees,
    notes: "",
    actionItems: [],
    // The first line of the history: the meeting was born "scheduled".
    statusHistory: [
      {
        status: "scheduled",
        note: "Meeting scheduled",
        byType: me ? "manager" : "organization",
        byEmployee: me ? me.employee._id : null,
        at: new Date(),
      },
    ],
  });
}

export async function findMeetingDocument(ids: MeetingIds, organizationId: string) {
  return Meeting.findOne({
    _id: ids.id,
    organization: organizationId,
  });
}

export async function saveMeeting(meeting: MeetingDocument) {
  return meeting.save();
}

export async function removeMeeting(meeting: MeetingDocument) {
  return Meeting.deleteOne({ _id: meeting._id });
}

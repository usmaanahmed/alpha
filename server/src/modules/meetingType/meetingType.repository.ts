import type { MeetingTypeInput } from "./meetingType.types.js";
import { MeetingTypeModel } from "./meetingType.model.js";
import { Meeting } from "../meeting/meeting.model.js";

export async function findMeetingTypes(organizationId: string) {
  return MeetingTypeModel.find({ organization: organizationId }).sort({ name: 1 }).lean();
}

export async function findMeetingTypeByName(organizationId: string, name: string) {
  return MeetingTypeModel.findOne({ organization: organizationId, name: name });
}

export async function findMeetingTypeById(organizationId: string, id: string) {
  return MeetingTypeModel.findOne({ _id: id, organization: organizationId });
}

export async function insertMeetingType(organizationId: string, input: MeetingTypeInput) {
  return MeetingTypeModel.create({
    organization: organizationId,
    name: input.name,
    icon: input.icon,
    color: input.color,
  });
}

// When a type is deleted, the meetings that used it simply become "no type".
export async function clearTypeFromMeetings(meetingTypeId: string) {
  await Meeting.updateMany({ category: meetingTypeId }, { category: null });
}

export async function removeMeetingType(meetingTypeId: string) {
  await MeetingTypeModel.deleteOne({ _id: meetingTypeId });
}

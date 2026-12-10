import type { MeetingTypeIds, MeetingTypeInput } from "./meetingType.types.js";
import * as repository from "./meetingType.repository.js";
import type { ServiceActor } from "../../types/service.types.js";

// GET /api/meeting-types
export async function getAllMeetingTypes(actor: ServiceActor) {
  const organizationId = String(actor.user?.organizationId);
  const types = await repository.findMeetingTypes(organizationId);
  return {
    status: "success",
    data: types,
  };
}

// POST /api/meeting-types
export async function createMeetingType(actor: ServiceActor, input: MeetingTypeInput) {
  const organizationId = String(actor.user?.organizationId);
  const sameName = await repository.findMeetingTypeByName(organizationId, input.name);
  if (sameName) {
    return {
      status: "invalid",
      message: "A meeting type with this name already exists",
    };
  }
  const created = await repository.insertMeetingType(organizationId, input);
  return {
    status: "success",
    message: "Meeting type added",
    data: created,
  };
}

// DELETE /api/meeting-types/:id
export async function deleteMeetingType(actor: ServiceActor, ids: MeetingTypeIds) {
  const organizationId = String(actor.user?.organizationId);
  const found = await repository.findMeetingTypeById(organizationId, ids.id);
  if (!found) {
    return {
      status: "not_found",
      message: "Meeting type not found",
    };
  }
  await repository.clearTypeFromMeetings(String(found._id));
  await repository.removeMeetingType(String(found._id));
  return {
    status: "success",
    message: "Meeting type deleted",
  };
}

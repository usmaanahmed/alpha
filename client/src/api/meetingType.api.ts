import { axiosClient } from "./axiosClient";
import type { MeetingCategory } from "@/types/meeting.types";

// What the small "add meeting type" form sends.
export interface MeetingTypeValues {
  name: string;
  icon: string;
  color: string;
}

export async function getMeetingTypesRequest() {
  const response = await axiosClient.get("/meeting-types");
  return response.data.data as MeetingCategory[];
}

export async function createMeetingTypeRequest(values: MeetingTypeValues) {
  const response = await axiosClient.post("/meeting-types", values);
  return response.data;
}

export async function deleteMeetingTypeRequest(id: string) {
  const response = await axiosClient.delete("/meeting-types/" + id);
  return response.data;
}

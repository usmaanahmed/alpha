import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getMeetingTypesRequest,
  createMeetingTypeRequest,
  deleteMeetingTypeRequest,
} from "@/api/meetingType.api";
import type { MeetingTypeValues } from "@/api/meetingType.api";
import { getErrorMessage } from "@/api/axiosClient";

// The meeting types of the organization, for the dropdown, the filter and
// the dashboard.
export function useMeetingTypes() {
  return useQuery({
    queryKey: ["meetingTypes"],
    queryFn: getMeetingTypesRequest,
  });
}

export function useCreateMeetingType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: MeetingTypeValues) => createMeetingTypeRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetingTypes"] });
      toast.success("Meeting type added");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteMeetingType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteMeetingTypeRequest(id),
    onSuccess: () => {
      // The meetings that used this type lose it, so they are read again.
      queryClient.invalidateQueries({ queryKey: ["meetingTypes"] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      toast.success("Meeting type deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

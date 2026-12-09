import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getEmployeesRequest,
  getEmployeeRequest,
  getEmployeeAttendanceRequest,
  getEmployeeLeavesRequest,
  getEmployeeLeaveBalanceRequest,
  getEmployeeActivityRequest,
  getEmployeeOverviewRequest,
  addEmployeeNoteRequest,
  deleteEmployeeNoteRequest,
  uploadEmployeeDocumentRequest,
  deleteEmployeeDocumentRequest,
  createEmployeeRequest,
  updateEmployeeRequest,
  updateMyProfileRequest,
  changeEmployeePasswordRequest,
  deleteEmployeeRequest,
  downloadEmployeeTemplateRequest,
  exportEmployeesRequest,
  importEmployeesRequest,
  bulkDeleteEmployeesRequest,
  bulkEmployeeStatusRequest,
} from "@/api/employee.api";
import type {
  CreateEmployeeValues,
  UpdateEmployeeValues,
  MyProfileValues,
} from "@/api/employee.api";
import type { BulkEmployeeResult } from "@/api/employee.api";
import { getErrorMessage } from "@/api/axiosClient";

// Every employee of my organization.
//
// enabled is there for the pages that read this list only when the person
// looking at them carries "employees.view". Left alone it is true, so every
// page that was written before this line keeps working exactly as it did.
export function useEmployees(enabled = true) {
  return useQuery({
    queryKey: ["employees"],
    queryFn: getEmployeesRequest,
    enabled: enabled,
  });
}

// One employee with all its details, for the detail page.
export function useEmployee(id: string) {
  return useQuery({
    queryKey: ["employee", id],
    queryFn: () => getEmployeeRequest(id),
  });
}

// The attendance of one employee for one month. month is 1 for January.
export function useEmployeeAttendance(input: {
  id: string;
  year: number;
  month: number;
}) {
  return useQuery({
    queryKey: ["employee", input.id, "attendance", input.year, input.month],
    queryFn: () => getEmployeeAttendanceRequest(input),
  });
}

// Every leave request of one employee.
export function useEmployeeLeaves(id: string) {
  return useQuery({
    queryKey: ["employee", id, "leaves"],
    queryFn: () => getEmployeeLeavesRequest(id),
  });
}

// The leave balance of one employee for one year.
export function useEmployeeLeaveBalance(input: { id: string; year: number }) {
  return useQuery({
    queryKey: ["employee", input.id, "leaveBalance", input.year],
    queryFn: () => getEmployeeLeaveBalanceRequest(input),
  });
}

// What one employee is busy with today, for the accordion of the table.
//
// isOpen is "the row is open right now". React Query only asks the server
// when it is true, so a table of fifty people makes no extra request at all
// until somebody really opens a row, and the answer is still in the cache
// when they close that row and open it again.
export function useEmployeeActivity(id: string, isOpen: boolean) {
  return useQuery({
    queryKey: ["employeeActivity", id],
    queryFn: () => getEmployeeActivityRequest(id),
    enabled: isOpen,
    // The panel says what is happening RIGHT NOW, so an answer older than a
    // minute is read again the next time the row is opened.
    staleTime: 60 * 1000,
  });
}

// The panels of the detail page: performance, hours, payroll, documents, notes.
export function useEmployeeOverview(id: string) {
  return useQuery({
    queryKey: ["employeeOverview", id],
    queryFn: () => getEmployeeOverviewRequest(id),
  });
}

export function useAddEmployeeNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addEmployeeNoteRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employeeOverview"] });
      toast.success("Note added");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteEmployeeNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteEmployeeNoteRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employeeOverview"] });
      toast.success("Note deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUploadEmployeeDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadEmployeeDocumentRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employeeOverview"] });
      toast.success("Document uploaded");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteEmployeeDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteEmployeeDocumentRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employeeOverview"] });
      toast.success("Document deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: CreateEmployeeValues) => createEmployeeRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      // The salary section of the form may have made a salary.
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      toast.success("Employee added");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string; values: UpdateEmployeeValues }) =>
      updateEmployeeRequest(input.id, input.values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      queryClient.invalidateQueries({ queryKey: ["salary"] });
      toast.success("Employee updated");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// The employee saves their own profile. The "My Profile" page reads the
// employee with the id "me", so those queries are refreshed.
export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: MyProfileValues) => updateMyProfileRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Profile updated");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// Change the login password of one employee.
export function useChangeEmployeePassword() {
  return useMutation({
    mutationFn: (input: { id: string; password: string }) =>
      changeEmployeePasswordRequest(input.id, input.password),
    onSuccess: () => {
      toast.success("Password changed");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDownloadEmployeeTemplate() {
  return useMutation({
    mutationFn: downloadEmployeeTemplateRequest,
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useExportEmployees() {
  return useMutation({
    mutationFn: exportEmployeesRequest,
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// The page shows the result itself (how many were added, which rows failed),
// so this hook only refreshes the table and reports a failed upload.
export function useImportEmployees() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => importEmployeesRequest(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      // The import may have created new departments.
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["active-departments"] });
    },
    onError: (error) => {
      // The message can be long (it lists the missing columns), so it stays longer.
      toast.error(getErrorMessage(error), { duration: 15000 });
    },
  });
}

// Tells the user how a bulk action went: the good news first, and then who
// was skipped and why (for example an employee who still has tasks).
function reportBulkResult(result: BulkEmployeeResult, doneText: string) {
  if (result.doneCount > 0) {
    toast.success(result.doneCount + " employee(s) " + doneText);
  }
  if (result.failures.length > 0) {
    const lines = result.failures
      .slice(0, 4)
      .map((failure) => failure.name + ": " + failure.message);
    toast.error(result.failures.length + " employee(s) skipped. " + lines.join(" | "), {
      duration: 12000,
    });
  }
}

export function useBulkDeleteEmployees() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => bulkDeleteEmployeesRequest(ids),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      reportBulkResult(result, "deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useBulkEmployeeStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { ids: string[]; status: "active" | "inactive" }) =>
      bulkEmployeeStatusRequest(input.ids, input.status),
    onSuccess: (result, input) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      reportBulkResult(result, "set to " + input.status);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteEmployeeRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

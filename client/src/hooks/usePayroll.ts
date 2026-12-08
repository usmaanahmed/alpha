import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getPayrollSettingsRequest,
  updatePayrollSettingsRequest,
  getPayslipsRequest,
  getPayslipRequest,
  generatePayrollRequest,
  updatePayslipRequest,
  markPayslipPaidRequest,
  deletePayslipRequest,
} from "@/api/payroll.api";
import type {
  PayrollSettingsValues,
  GeneratePayrollValues,
  PayslipValues,
} from "@/api/payroll.api";
import { getErrorMessage } from "@/api/axiosClient";

// The payroll settings, with the leave types for the dropdown.
export function usePayrollSettings(enabled: boolean) {
  return useQuery({
    queryKey: ["payrollSettings", "full"],
    queryFn: () => getPayrollSettingsRequest(),
    enabled: enabled,
  });
}

// The payslips of one month. The year and the month are part of the key, so
// moving to another month really reads that month.
export function usePayslips(year: number, month: number) {
  return useQuery({
    queryKey: ["payslips", year, month],
    queryFn: () => getPayslipsRequest(year, month),
  });
}

// One payslip, for the detail dialog. enabled: false while it is closed.
export function usePayslip(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ["payslip", id],
    queryFn: () => getPayslipRequest(id),
    enabled: enabled,
  });
}

// After a change the payslips are read again. The leave balance is read
// again too, because half days are taken from the annual leave.
function reloadPayroll(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["payslips"] });
  queryClient.invalidateQueries({ queryKey: ["payslip"] });
  queryClient.invalidateQueries({ queryKey: ["leaveBalance"] });
}

export function useUpdatePayrollSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: PayrollSettingsValues) => updatePayrollSettingsRequest(values),
    onSuccess: () => {
      // The salary list counts its amounts with these settings.
      queryClient.invalidateQueries({ queryKey: ["payrollSettings"] });
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      queryClient.invalidateQueries({ queryKey: ["salary"] });
      toast.success("Payroll settings saved");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useGeneratePayroll() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: GeneratePayrollValues) => generatePayrollRequest(values),
    onSuccess: (message) => {
      reloadPayroll(queryClient);
      toast.success(message);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUpdatePayslip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string; values: PayslipValues }) =>
      updatePayslipRequest(input.id, input.values),
    onSuccess: () => {
      reloadPayroll(queryClient);
      toast.success("Payslip updated");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useMarkPayslipPaid() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markPayslipPaidRequest(id),
    onSuccess: () => {
      reloadPayroll(queryClient);
      toast.success("Payslip marked as paid");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// Pays many payslips one after the other with the same server route, so every
// payslip gets the same checks (for example the loan installment).
export function useMarkManyPayslipsPaid() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      let paidCount = 0;
      let failedCount = 0;

      for (const id of ids) {
        try {
          await markPayslipPaidRequest(id);
          paidCount = paidCount + 1;
        } catch {
          failedCount = failedCount + 1;
        }
      }

      return { paidCount: paidCount, failedCount: failedCount };
    },
    onSuccess: (result) => {
      reloadPayroll(queryClient);

      if (result.paidCount > 0) {
        toast.success(result.paidCount + " payslips marked as paid");
      }
      if (result.failedCount > 0) {
        toast.error(result.failedCount + " payslips could not be paid");
      }
    },
  });
}

export function useDeletePayslip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deletePayslipRequest(id),
    onSuccess: () => {
      reloadPayroll(queryClient);
      toast.success("Payslip deleted");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

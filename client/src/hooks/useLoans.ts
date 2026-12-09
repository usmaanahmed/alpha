import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getLoanEmployeesRequest,
  createLoanRequest,
  collectInstallmentRequest,
  getPendingLoansRequest,
  getAllLoansRequest,
  getEmployeeLoansRequest,
  getMyLoansRequest,
} from "@/api/loan.api";
import type { LoanValues } from "@/api/loan.api";
import { getErrorMessage } from "@/api/axiosClient";

// The employees of the "Apply Loan" page.
export function useLoanEmployees() {
  return useQuery({
    queryKey: ["loanEmployees"],
    queryFn: getLoanEmployeesRequest,
  });
}

// Save the loan an admin applied for.
export function useCreateLoan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: LoanValues) => createLoanRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendingLoans"] });
      queryClient.invalidateQueries({ queryKey: ["allLoans"] });
      toast.success("Loan applied successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// Collect one installment of a loan.
export function useCollectInstallment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      loanId: string;
      year: number;
      month: number;
      amount: number;
    }) =>
      collectInstallmentRequest(input),
    onSuccess: () => {
      // The paid and the remaining amounts changed, so read the list again.
      queryClient.invalidateQueries({ queryKey: ["pendingLoans"] });
      queryClient.invalidateQueries({ queryKey: ["allLoans"] });
      toast.success("Installment collected successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// The loans of the "Pending Installments" page.
export function usePendingLoans() {
  return useQuery({
    queryKey: ["pendingLoans"],
    queryFn: getPendingLoansRequest,
  });
}

// The loans of the "Loans" page, grouped by employee.
export function useAllLoans() {
  return useQuery({
    queryKey: ["allLoans"],
    queryFn: getAllLoansRequest,
  });
}

// The loans of the employee who is logged in, for their dashboard.
export function useMyLoans() {
  return useQuery({
    queryKey: ["myLoans"],
    queryFn: getMyLoansRequest,
  });
}

// The loans of one employee, for the employee profile page.
export function useEmployeeLoans(employeeId: string) {
  return useQuery({
    queryKey: ["allLoans", "employee", employeeId],
    queryFn: () => getEmployeeLoansRequest(employeeId),
    enabled: employeeId !== "",
  });
}

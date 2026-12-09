import { axiosClient } from "./axiosClient";
import type { EmployeeLoanGroup, LoanEmployeesResponse, PendingLoan } from "@/types/loan.types";

// The employees with the loan amount each of them can apply for.
export async function getLoanEmployeesRequest() {
  const response = await axiosClient.get("/loans/employees");
  return response.data.data as LoanEmployeesResponse;
}

// What the "Apply Loan" window sends.
export interface LoanValues {
  employeeId: string;
  amount: number;
  // A car loan: amount is the price of the car.
  loanType?: "normal" | "car";
  // Only for a loan from before this software: the day it was taken
  // ("2026-03-15") and the payments already made, month by month.
  loanDate?: string;
  payments?: { year: number; month: number; amount: number }[];
}

// Save the loan of one employee.
export async function createLoanRequest(values: LoanValues) {
  const response = await axiosClient.post("/loans", values);
  return response.data;
}

// Collect the installment of one month of one loan, with the amount the
// employee really pays. The server checks the month and the amount again.
export async function collectInstallmentRequest(input: {
  loanId: string;
  year: number;
  month: number;
  amount: number;
}) {
  const response = await axiosClient.post("/loans/" + input.loanId + "/collect", {
    year: input.year,
    month: input.month,
    amount: input.amount,
  });
  return response.data;
}

// The loans that still have an amount left to collect.
export async function getPendingLoansRequest() {
  const response = await axiosClient.get("/loans/pending");
  return response.data.data as PendingLoan[];
}

// Every loan, grouped by employee.
export async function getAllLoansRequest() {
  const response = await axiosClient.get("/loans/all");
  return response.data.data as EmployeeLoanGroup[];
}

// The loans of the employee who is logged in. null when they never took one.
export async function getMyLoansRequest() {
  const response = await axiosClient.get("/loans/mine");
  return response.data.data as EmployeeLoanGroup | null;
}

// The loans of one employee. null when the employee never took a loan.
export async function getEmployeeLoansRequest(employeeId: string) {
  const response = await axiosClient.get("/loans/employee/" + employeeId);
  return response.data.data as EmployeeLoanGroup | null;
}

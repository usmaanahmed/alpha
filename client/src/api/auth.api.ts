import { axiosClient } from "./axiosClient";
import type { AuthUser } from "@/types/auth.types";

export interface LoginValues {
  email: string;
  password: string;
}

// Send the email and password to the server.
export async function loginRequest(values: LoginValues) {
  const response = await axiosClient.post("/auth/login", values);
  return response.data.data as AuthUser;
}

// Ask the server who is logged in right now.
export async function getMyProfileRequest() {
  const response = await axiosClient.get("/auth/me");
  return response.data.data as AuthUser;
}

export interface ChangeMyPasswordValues {
  currentPassword: string;
  newPassword: string;
}

// Change the password of the logged in user.
export async function changeMyPasswordRequest(values: ChangeMyPasswordValues) {
  const response = await axiosClient.patch("/auth/change-password", values);
  return response.data;
}

// Tell the server to delete the login cookie.
export async function logoutRequest() {
  const response = await axiosClient.post("/auth/logout");
  return response.data;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangeMyPasswordInput {
  currentPassword: string;
  newPassword: string;
}

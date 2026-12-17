import { User } from "./user.model.js";

// Login needs the password hash to compare credentials.
export async function findUserByEmail(email: string) {
  return User.findOne({ email: email });
}

// Changing the password needs the old hash, to check the current password.
export async function findUserWithPassword(userId: string | undefined) {
  return User.findById(userId);
}

// Save a new password hash for one user.
export async function updateUserPasswordById(userId: string, hashedPassword: string) {
  return User.updateOne({ _id: userId }, { password: hashedPassword });
}

// Profile responses never need the password hash.
export async function findUserProfile(userId: string | undefined) {
  return User.findById(userId).select("-password");
}

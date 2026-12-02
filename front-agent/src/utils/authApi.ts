import type { AuthSession, UserSummary } from "../types";
import http from "./http";

const authRequest = { skipUserHeader: true, preserveSessionOnUnauthorized: true, silent: true };

export async function signIn(username: string, password: string): Promise<AuthSession> {
  const result = await http.post<{ access_token: string; expires_in: number; user: UserSummary }>({
    ...authRequest, url: "/auth/login", data: { username, password },
  });
  return {
    user: result.user,
    accessToken: result.access_token,
    expiresAt: Date.now() + result.expires_in * 1000,
  };
}

export function registerAccount(data: { username: string; email: string; password: string; displayName?: string }) {
  return http.post<UserSummary>({ ...authRequest, url: "/auth/register", data });
}

export function requestReset(email: string) {
  return http.post<{ message: string }>({
    ...authRequest, url: "/auth/request-password-reset", data: { email },
  });
}

export function resetPassword(token: string, newPassword: string) {
  return http.post<void>({
    ...authRequest, url: "/auth/reset-password", data: { token, new_password: newPassword },
  });
}

export function changePassword(accessToken: string, currentPassword: string, newPassword: string) {
  return http.post<void>({
    ...authRequest, url: "/auth/change-password",
    headers: { Authorization: "Bearer " + accessToken },
    data: { current_password: currentPassword, new_password: newPassword },
  });
}

export function signOut(accessToken: string) {
  return http.post<void>({
    ...authRequest, url: "/auth/logout",
    headers: { Authorization: "Bearer " + accessToken },
  });
}

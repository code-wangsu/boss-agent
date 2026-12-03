import http from "@/utils/http";
import type { AdminUser } from "@/utils/auth";

export interface LoginPayload {
  username: string;
  password: string;
}

export interface LoginResult {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: AdminUser;
}

export function loginApi(data: LoginPayload): Promise<LoginResult> {
  return http.post<LoginResult>({
    url: "/auth/login",
    data,
    skipAuth: true,
  });
}

export function logoutApi(): Promise<void> {
  return http.post<void>({
    url: "/auth/logout",
    silent: true,
  });
}

export function getProfileApi(): Promise<AdminUser> {
  return http.get<AdminUser>({
    url: "/auth/me",
    silent: true,
  });
}

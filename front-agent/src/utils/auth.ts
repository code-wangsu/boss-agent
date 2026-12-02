import type { AuthSession } from "../types";

const STORAGE_KEY = "insurance-mall-auth-v2";

export function readSession(): AuthSession | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    const session = value ? (JSON.parse(value) as AuthSession) : null;
    if (session?.accessToken && session.user?.id && session.expiresAt > Date.now()) return session;
    if (value) clearSession();
    return null;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

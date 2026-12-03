export interface AdminUser {
  id: number;
  username: string;
  email: string;
  displayName: string | null;
}

export interface AdminSession {
  token: string;
  user: AdminUser;
}

const SESSION_KEY = "insurance-admin-session";

export const DEMO_ADMIN_SESSION: AdminSession = {
  token: "demo-admin-token",
  user: {
    id: 1,
    username: "admin",
    email: "admin@anxinbao.local",
    displayName: "系统管理员",
  },
};

export function readSession(): AdminSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminSession) : null;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session: AdminSession): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(SESSION_KEY);
}

import { computed, shallowRef } from "vue";
import { defineStore } from "pinia";
import { loginApi, logoutApi } from "@/api/auth";
import {
  clearSession,
  DEMO_ADMIN_SESSION,
  readSession,
  saveSession,
  type AdminSession,
} from "@/utils/auth";

export const useUserStore = defineStore("user", () => {
  const session = shallowRef<AdminSession | null>(readSession());

  const isAuthenticated = computed(() => Boolean(session.value?.token));
  const displayName = computed(
    () =>
      session.value?.user?.displayName ||
      session.value?.user?.username ||
      "系统管理员",
  );

  function setSession(next: AdminSession) {
    saveSession(next);
    session.value = next;
  }

  async function login(username: string, password: string) {
    const result = await loginApi({ username, password });
    setSession({
      token: result.access_token,
      user: result.user,
    });
  }

  function loginAsDemo() {
    setSession(DEMO_ADMIN_SESSION);
  }

  async function logout() {
    if (
      session.value?.token &&
      session.value.token !== DEMO_ADMIN_SESSION.token
    ) {
      await logoutApi().catch(() => undefined);
    }
    clearSession();
    session.value = null;
  }

  return {
    session,
    isAuthenticated,
    displayName,
    login,
    loginAsDemo,
    logout,
  };
});

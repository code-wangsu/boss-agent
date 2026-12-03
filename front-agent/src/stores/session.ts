import { computed, ref, watch } from "vue";
import { defineStore } from "pinia";
import {
  readSession,
  saveSession,
  clearSession,
} from "../utils/auth";
import type { AuthSession } from "../types";
export const useSessionStore = defineStore("session", () => {
  const session = ref<AuthSession | null>(readSession());
  const expired = ref(false);
  const isAuthenticated = computed(() => !!session.value && session.value.expiresAt > Date.now());
  function login(nextSession: AuthSession) {
    expired.value = false;
    saveSession(nextSession);
    session.value = nextSession;
  }
  function logout() {
    expired.value = false;
    clearSession();
    session.value = null;
  }
  watch(session, (current, _, cleanup) => {
    if (!current) return;
    const timer = window.setTimeout(() => {
      logout();
      expired.value = true;
    }, Math.max(0, current.expiresAt - Date.now()));
    cleanup(() => window.clearTimeout(timer));
  }, { immediate: true, flush: "sync" });

  return { session, isAuthenticated, expired, login, logout };
});

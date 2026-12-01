import { computed, ref } from "vue";
import { defineStore } from "pinia";
import {
  readSession,
  saveSession,
  clearSession,
  DEFAULT_SESSION,
} from "../utils/auth";
import type { AuthSession } from "../types";
export const useSessionStore = defineStore("session", () => {
  const session = ref<AuthSession | null>(readSession());
  const isAuthenticated = computed(() => !!session.value?.user?.id);
  function login(nextSession: AuthSession = DEFAULT_SESSION) {
    saveSession(nextSession);
    session.value = nextSession;
  }
  function logout() {
    clearSession();
    session.value = null;
  }
  return { session, isAuthenticated, login, logout };
});

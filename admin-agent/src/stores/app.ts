import { shallowRef, watch } from "vue";
import { defineStore } from "pinia";
import type { AdminThemeName } from "@/types/menu";

const STORAGE_KEY = "insurance-admin-appearance";
const VALID_THEMES: AdminThemeName[] = [
  "light-blue",
  "mint-green",
  "omp-blue",
  "qin-purple",
];

function readSavedAppearance(): {
  theme: AdminThemeName;
  sidebarCollapsed: boolean;
} {
  if (typeof window === "undefined") {
    return { theme: "light-blue", sidebarCollapsed: false };
  }
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      theme: VALID_THEMES.includes(raw.theme) ? raw.theme : "light-blue",
      sidebarCollapsed: Boolean(raw.sidebarCollapsed),
    };
  } catch {
    return { theme: "light-blue", sidebarCollapsed: false };
  }
}

export const useAppStore = defineStore("app", () => {
  const saved = readSavedAppearance();
  const theme = shallowRef<AdminThemeName>(saved.theme);
  const sidebarCollapsed = shallowRef<boolean>(saved.sidebarCollapsed);

  function applyTheme() {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.appTheme = theme.value;
    }
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            theme: theme.value,
            sidebarCollapsed: sidebarCollapsed.value,
          }),
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  watch([theme, sidebarCollapsed], applyTheme, {
    immediate: true,
    flush: "sync",
  });

  function setTheme(next: AdminThemeName) {
    theme.value = next;
  }

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  }

  return {
    theme,
    sidebarCollapsed,
    setTheme,
    toggleSidebar,
  };
});

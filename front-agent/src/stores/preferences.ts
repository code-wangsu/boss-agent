import { ref, watch } from "vue";
import { defineStore } from "pinia";
import { i18n } from "../configs/i18n";
import type { AppLocale, ThemeName } from "../configs/themes";
const STORAGE_KEY = "front-agent-preferences";
function readPreferences(): { theme: ThemeName; locale: AppLocale } {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      theme: ["green", "blue", "purple"].includes(saved.theme)
        ? saved.theme
        : "green",
      locale: saved.locale === "en-US" ? "en-US" : "zh-CN",
    };
  } catch {
    return { theme: "green", locale: "zh-CN" };
  }
}
export const usePreferencesStore = defineStore("preferences", () => {
  const saved = readPreferences();
  const theme = ref<ThemeName>(saved.theme),
    locale = ref<AppLocale>(saved.locale);
  function applyPreferences() {
    document.documentElement.dataset.theme = theme.value;
    document.documentElement.lang = locale.value;
    i18n.global.locale.value = locale.value;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme: theme.value, locale: locale.value }),
      );
    } catch {
      /* Preferences continue to work when storage is unavailable. */
    }
  }
  watch([theme, locale], applyPreferences, { immediate: true, flush: "sync" });
  function setTheme(value: ThemeName) {
    theme.value = value;
  }
  function setLocale(value: AppLocale) {
    locale.value = value;
  }
  return { theme, locale, setTheme, setLocale };
});

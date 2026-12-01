export const themeOptions = [
  { value: "green", label: "theme.green", color: "#0b8a72" },
  { value: "blue", label: "theme.blue", color: "#2563eb" },
  { value: "purple", label: "theme.purple", color: "#7c3aed" },
] as const;
export type ThemeName = (typeof themeOptions)[number]["value"];
export type AppLocale = "zh-CN" | "en-US";
export const localeOptions = [
  { value: "zh-CN", label: "简体中文" },
  { value: "en-US", label: "English" },
] as const;

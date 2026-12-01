export const MOBILE_BREAKPOINT = 768;
export function preferredPlatform(): "pc" | "mobile" {
  const forced = import.meta.env.VITE_PLATFORM;
  return forced === "pc" || forced === "mobile"
    ? forced
    : window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches
      ? "mobile"
      : "pc";
}

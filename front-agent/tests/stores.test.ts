// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useSessionStore } from "../src/stores/session";
import { usePreferencesStore } from "../src/stores/preferences";
import { i18n } from "../src/configs/i18n";
describe("persistent shared application stores", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });
  it("shares login session and clears persisted login on logout", () => {
    const store = useSessionStore();
    store.login({
      accessToken: "test-token",
      expiresAt: Date.now() + 60_000,
      user: { id: 1, username: "heima", email: "heima@example.com", displayName: null },
    });
    expect(store.isAuthenticated).toBe(true);
    setActivePinia(createPinia());
    const restored = useSessionStore();
    expect(restored.session?.user.id).toBe(1);
    restored.logout();
    expect(localStorage.getItem("insurance-mall-auth-v2")).toBeNull();
  });
  it("applies and persists locale and theme", () => {
    const store = usePreferencesStore();
    store.setTheme("purple");
    store.setLocale("en-US");
    expect(document.documentElement.dataset.theme).toBe("purple");
    expect(i18n.global.locale.value).toBe("en-US");
    setActivePinia(createPinia());
    const restored = usePreferencesStore();
    expect(restored.theme).toBe("purple");
    expect(restored.locale).toBe("en-US");
  });
});

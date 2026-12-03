// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import {
  applicationLocation,
  platformForPath,
  protectedDestination,
} from "../src/utils/navigation";
import { router } from "../src/routes";
import { useSessionStore } from "../src/stores/session";

describe("两端路由和登录续接", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    window.scrollTo = vi.fn();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });

  it("移动端投保保留方案参数", () => {
    expect(
      applicationLocation("mobile", {
        productId: "1",
        planId: "p/a",
        itemId: "i",
      }),
    ).toEqual({
      path: "/m/apply",
      query: { product_id: "1", plan_id: "p/a", item_id: "i" },
    });
  });
  it("PC 和移动端分别识别，避免普通路径误判", () => {
    expect(platformForPath("/m/advisor")).toBe("mobile");
    expect(platformForPath("/medical")).toBe("pc");
  });
  it("未登录保留原始受保护地址，已登录可以访问", () => {
    expect(protectedDestination("/m/apply?plan_id=p&item_id=i", false)).toEqual(
      { path: "/m/login", query: { redirect: "/m/apply?plan_id=p&item_id=i" } },
    );
    expect(protectedDestination("/advisor", true)).toBeNull();
  });
  it("默认未登录访问首页和未知路径会跳转登录页，登录后可正常访问", async () => {
    await router.replace("/");
    await router.isReady();
    expect(router.currentRoute.value.path).toBe("/login");
    expect(router.currentRoute.value.query.redirect).toBe("/");

    await router.replace("/m");
    expect(router.currentRoute.value.path).toBe("/m/login");
    expect(router.currentRoute.value.query.redirect).toBe("/m");

    await router.replace("/unknown-route");
    expect(router.currentRoute.value.path).toBe("/login");
    expect(router.currentRoute.value.query.redirect).toBe("/");

    useSessionStore().login({
      accessToken: "test-token",
      expiresAt: Date.now() + 60_000,
      user: { id: 1, username: "heima", email: "heima@example.com", displayName: null },
    });
    await router.replace("/");
    expect(router.currentRoute.value.path).toBe("/");
    await router.replace("/m");
    expect(router.currentRoute.value.path).toBe("/m");
  }, 15000);
});

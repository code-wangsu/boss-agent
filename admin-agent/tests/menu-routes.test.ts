import { describe, expect, it } from "vitest";
import { ADMIN_MENUS } from "@/router/menus";
import { adminRoutes } from "@/router";

describe("admin-agent menus and routes", () => {
  it("contains exactly 系统管理 (4 menus) and 产品管理 (1 menu)", () => {
    expect(ADMIN_MENUS.map((m) => m.label)).toEqual(["系统管理", "产品管理"]);
    expect(ADMIN_MENUS[0].children?.map((c) => c.label)).toEqual([
      "文件管理",
      "用户管理",
      "字典管理",
      "角色管理",
    ]);
    expect(ADMIN_MENUS[1].children?.map((c) => c.label)).toEqual(["产品列表"]);
  });

  it("registers routes for every menu path", () => {
    const layoutRoute = adminRoutes.find((r) => r.path === "/");
    const childPaths = new Set(
      (layoutRoute?.children || []).map((c) => `/${c.path}`),
    );
    const menuPaths = ADMIN_MENUS.flatMap((g) =>
      (g.children || []).map((c) => c.path!),
    );
    for (const p of menuPaths) {
      expect(childPaths.has(p)).toBe(true);
    }
  });
});

import { describe, expect, it } from "vitest";
import {
  applicationLocation,
  platformForPath,
  protectedDestination,
} from "../src/utils/navigation";

describe("两端路由和登录续接", () => {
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
});

import { describe, expect, it } from "vitest";
import { convertRpxValue } from "../src/configs/rpx";

describe("750rpx 移动端设计尺寸", () => {
  it("按750宽度转换为视口单位，保留px和其他单位", () => {
    expect(convertRpxValue("32rpx 1px 100%")).toBe(
      "min(4.266667vw, 30.72px) 1px 100%",
    );
    expect(convertRpxValue("calc(100% - 24rpx)")).toBe(
      "calc(100% - min(3.2vw, 23.04px))",
    );
  });
});

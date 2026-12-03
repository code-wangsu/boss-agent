import { describe, expect, it, vi } from "vitest";
import http, { API_BASE, Interceptor } from "@/utils/http";
import { saveSession } from "@/utils/auth";
import {
  createProduct,
  deleteProduct,
  getProductList,
  updateProduct,
} from "@/api/product";
import { uploadFileToCos } from "@/api/file";

describe("admin-agent http wrapper", () => {
  it("loads API_BASE from .env and unwraps ApiResponse envelope", () => {
    expect(API_BASE).toBe("/api/v1");

    const interceptor = new Interceptor();
    saveSession({
      token: "jwt-token-123",
      user: {
        id: 1,
        username: "admin",
        email: "admin@example.com",
        displayName: "Admin",
      },
    });

    const reqConfig = interceptor.handleRequest({
      url: "/products",
      headers: {} as never,
    });
    expect(reqConfig.baseURL).toBe("/api/v1");
    expect(reqConfig.headers.get("Authorization")).toBe("Bearer jwt-token-123");

    const unwrapped = interceptor.handleResponse({
      status: 200,
      config: reqConfig,
      data: {
        successful: true,
        code: "200",
        message: "请求成功",
        data: { items: [{ id: 1 }], total: 1, page: 1, page_size: 10 },
      },
    } as never);
    expect(unwrapped).toEqual({
      items: [{ id: 1 }],
      total: 1,
      page: 1,
      page_size: 10,
    });
  });

  it("calls product CRUD endpoints through axios instance", async () => {
    const reqSpy = vi
      .spyOn(http.instance, "request")
      .mockResolvedValue({ items: [], total: 0 } as never);

    await getProductList({ category: "medical", page: 1, page_size: 10 });
    expect(reqSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "GET",
        url: "/products",
        params: {
          include_inactive: true,
          category: "medical",
          page: 1,
          page_size: 10,
        },
      }),
    );

    await createProduct({
      name: "测试医疗险",
      clause_name: "测试条款.pdf",
      category: "medical",
      insurer: "测试保司",
      status: "active",
    });
    expect(reqSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "POST",
        url: "/products",
      }),
    );

    await updateProduct(9, { name: "更新产品" });
    expect(reqSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "PUT",
        url: "/products/9",
      }),
    );

    await deleteProduct(9);
    expect(reqSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "DELETE",
        url: "/products/9",
      }),
    );

    const file = new File(["hello"], "cover.png", { type: "image/png" });
    await uploadFileToCos(file, "images");
    expect(reqSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "POST",
        url: "/files/upload",
      }),
    );
    const lastCallData = reqSpy.mock.calls.at(-1)?.[0]?.data;
    expect(lastCallData).toBeInstanceOf(FormData);
  });
});

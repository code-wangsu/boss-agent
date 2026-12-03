// @vitest-environment jsdom
import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { i18n } from "../src/configs/i18n";
import { clearSession, saveSession } from "../src/utils/auth";
import http, {
  API_BASE,
  ApiError,
  Interceptor,
  LONG_REQUEST_TIMEOUT,
  REQUEST_TIMEOUT,
  Request,
} from "../src/utils/http";
import * as helper from "../src/utils/http/helper";
import {
  HTTP_STATUS_MESSAGE_MAP,
  HTTP_STATUS_NOT_FOUND,
  HTTP_STATUS_UNAUTHORIZED,
} from "../src/utils/http/status";
import {
  createChatThread,
  deleteChatThread,
  getInsurancePlan,
  listProducts,
  markPlanItemInsured,
} from "../src/utils/api";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  helper.resetLoadingState();
});

describe("http env configuration", () => {
  it("loads API_BASE and timeout defaults from .env", () => {
    expect(API_BASE).toBe("/api/v1");
    expect(REQUEST_TIMEOUT).toBe(30000);
    expect(LONG_REQUEST_TIMEOUT).toBe(60000);
  });
});

describe("Interceptor request handling", () => {
  it("applies baseURL, Accept-Language, x-user-id and skips header when requested", () => {
    const interceptor = new Interceptor();
    i18n.global.locale.value = "en-US";
    saveSession({
      accessToken: "test-token",
      expiresAt: Date.now() + 60_000,
      user: {
        id: 42,
        username: "tester",
        email: "tester@example.com",
        displayName: "Tester",
      },
    });

    const config = interceptor.handleRequest({
      url: "/chat-threads",
      headers: {} as never,
    });
    expect(config.baseURL).toBe(API_BASE);
    expect(config.headers.get("Accept-Language")).toBe("en-US");
    expect(config.headers.get("x-user-id")).toBe("42");
    expect(config.headers.get("Authorization")).toBe("Bearer test-token");

    const skipped = interceptor.handleRequest({
      url: "/products",
      skipUserHeader: true,
      headers: {} as never,
    });
    expect(skipped.headers.has("x-user-id")).toBe(false);
    expect(skipped.headers.has("Authorization")).toBe(false);
  });

  it("removes Content-Type for FormData and toggles loading symmetrically", () => {
    const interceptor = new Interceptor();
    const showSpy = vi
      .spyOn(helper, "showFullScreenLoading")
      .mockImplementation(() => {});
    const hideSpy = vi
      .spyOn(helper, "hideFullScreenLoading")
      .mockImplementation(() => {});

    const formData = new FormData();
    const reqConfig = interceptor.handleRequest({
      url: "/upload",
      data: formData,
      loading: true,
      loadingMessage: "上传中",
      headers: { "Content-Type": "application/json" } as never,
    });

    expect(reqConfig.headers.has("Content-Type")).toBe(false);
    expect(showSpy).toHaveBeenCalledWith("上传中");

    const result = interceptor.handleResponse({
      status: 200,
      data: [{ id: 1 }],
      config: reqConfig,
      headers: {},
      statusText: "OK",
    } as never);

    expect(result).toEqual([{ id: 1 }]);
    expect(hideSpy).toHaveBeenCalledTimes(1);
  });
});

describe("Interceptor response and error handling", () => {
  it("handles 204, rawResponse, and business failure codes", async () => {
    const interceptor = new Interceptor();
    const errorToastSpy = vi
      .spyOn(helper, "showErrorToast")
      .mockImplementation(() => {});

    expect(
      interceptor.handleResponse({
        status: 204,
        data: "",
        config: {},
      } as never),
    ).toBeUndefined();

    const raw = { status: 200, data: { ok: true }, config: { rawResponse: true } };
    expect(interceptor.handleResponse(raw as never)).toBe(raw);

    await expect(
      interceptor.handleResponse({
        status: 200,
        data: { code: "500", message: "业务处理失败" },
        config: {},
      } as never),
    ).rejects.toMatchObject({
      name: "BusinessError",
      message: "业务处理失败",
      notified: true,
    });
    expect(errorToastSpy).toHaveBeenCalledWith("业务处理失败");

    const passthrough = {
      status: 200,
      data: { code: "500", message: "自行处理" },
      config: { hasMessage: true },
    };
    expect(interceptor.handleResponse(passthrough as never)).toEqual(
      passthrough.data,
    );

    expect(
      interceptor.handleResponse({
        status: 200,
        data: {
          successful: true,
          code: "200",
          message: "请求成功",
          data: { id: "thread-1", title: "新会话" },
        },
        config: {},
      } as never),
    ).toEqual({ id: "thread-1", title: "新会话" });

    expect(
      interceptor.handleResponse({
        status: 200,
        data: {
          successful: true,
          code: "200",
          message: "删除成功",
          data: null,
        },
        config: {},
      } as never),
    ).toBeNull();
  });

  it("maps FastAPI detail, status fallback, 401 session clear, and ignores cancel", async () => {
    const interceptor = new Interceptor();
    const errorToastSpy = vi
      .spyOn(helper, "showErrorToast")
      .mockImplementation(() => {});

    saveSession({
      accessToken: "test-token",
      expiresAt: Date.now() + 60_000,
      user: {
        id: 1,
        username: "heima",
        email: "heima@example.com",
        displayName: "Heima",
      },
    });

    await expect(
      interceptor.handleError({
        config: {},
        response: {
          status: HTTP_STATUS_UNAUTHORIZED,
          data: { detail: "未登录或凭证已失效" },
        },
      }),
    ).rejects.toMatchObject({
      status: HTTP_STATUS_UNAUTHORIZED,
      message: "未登录或凭证已失效",
      notified: true,
    });
    expect(localStorage.getItem("insurance-mall-auth-v2")).toBeNull();
    expect(errorToastSpy).toHaveBeenCalledWith("未登录或凭证已失效");

    i18n.global.locale.value = "en-US";
    await expect(
      interceptor.handleError({
        config: { silent: true },
        response: { status: HTTP_STATUS_NOT_FOUND, data: {} },
      }),
    ).rejects.toMatchObject({
      status: HTTP_STATUS_NOT_FOUND,
      message: HTTP_STATUS_MESSAGE_MAP[HTTP_STATUS_NOT_FOUND]["en-US"],
      notified: false,
    });
    expect(errorToastSpy).toHaveBeenCalledTimes(1);

    const cancelErr = new axios.CanceledError("aborted");
    await expect(interceptor.handleError(cancelErr)).rejects.toBe(cancelErr);
    expect(errorToastSpy).toHaveBeenCalledTimes(1);
    clearSession();
  });
});

describe("Request class and api module integration", () => {
  it("delegates shortcut methods and api wrappers to axios request", async () => {
    const client = new Request();
    const reqSpy = vi
      .spyOn(client.instance, "request")
      .mockResolvedValue({ ok: true });

    await client.get({ url: "/a" });
    await client.post({ url: "/b", data: { x: 1 } });
    await client.put({ url: "/c", data: { x: 2 } });
    await client.patch({ url: "/d", data: { x: 3 } });
    await client.delete({ url: "/e" });

    expect(reqSpy.mock.calls.map((c) => c[0].method)).toEqual([
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
    ]);

    const httpSpy = vi
      .spyOn(http.instance, "request")
      .mockResolvedValue([] as never);

    await listProducts("medical", 2, 12);
    expect(httpSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "GET",
        url: "/products",
        params: { category: "medical", page: 2, page_size: 12 },
        skipUserHeader: true,
      }),
    );

    await markPlanItemInsured(7, "plan-1", "item-1");
    expect(httpSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "PATCH",
        url: "/insurance-plans/plan-1/items/item-1/insured",
        userId: 7,
      }),
    );

    await getInsurancePlan(7, "plan-1");
    expect(httpSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "GET",
        url: "/insurance-plans/plan-1",
        userId: 7,
        silent: true,
      }),
    );

    await createChatThread(7, "咨询");
    expect(httpSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "POST",
        url: "/chat-threads",
        userId: 7,
        data: { title: "咨询" },
      }),
    );

    await deleteChatThread(7, "t-1");
    expect(httpSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: "DELETE",
        url: "/chat-threads/t-1",
        userId: 7,
      }),
    );
  });
});

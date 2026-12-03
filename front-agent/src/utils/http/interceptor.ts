import axios, {
  AxiosHeaders,
  type AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { i18n } from "../../configs/i18n";
import { clearSession, readSession } from "../auth";
import { API_BASE } from "./env";
import {
  hideFullScreenLoading,
  showErrorToast,
  showFullScreenLoading,
} from "./helper";
import {
  ApiError,
  AXIOS_TIMEOUT_CODE,
  BUSINESS_SUCCESS_CODES,
  BUSINESS_UNAUTHORIZED_CODE,
  DEFAULT_ERROR_MESSAGE,
  HTTP_STATUS_MESSAGE_MAP,
  HTTP_STATUS_NO_CONTENT,
  HTTP_STATUS_OK,
  HTTP_STATUS_UNAUTHORIZED,
  NETWORK_ERROR_MESSAGE,
  TIMEOUT_ERROR_MESSAGE,
  type SupportedLocale,
} from "./status";
import type { HttpRequestConfig } from "./types";

export type InternalHttpRequestConfig = InternalAxiosRequestConfig &
  HttpRequestConfig;

/**
 * Axios 拦截器封装：
 * 1. 统一注入 .env 中的 baseURL、语言头、x-user-id 与全屏 loading
 * 2. 统一解包响应数据并校验业务状态码
 * 3. 统一提取 FastAPI / 通用后端错误消息并包装为 ApiError
 */
export default class Interceptor {
  /**
   * 请求拦截处理：补齐 baseURL、Accept-Language、x-user-id 及可选 loading。
   */
  handleRequest(config: InternalHttpRequestConfig): InternalHttpRequestConfig {
    const nextConfig: InternalHttpRequestConfig = { ...config };
    const headers = AxiosHeaders.from(nextConfig.headers);

    nextConfig.baseURL = nextConfig.baseURL || API_BASE;

    if (!headers.has("Accept-Language")) {
      headers.set("Accept-Language", this.getCurrentLocale());
    }

    const session = readSession();
    const resolvedUserId =
      nextConfig.userId ??
      (nextConfig.skipUserHeader ? undefined : session?.user?.id);
    if (
      resolvedUserId !== undefined &&
      resolvedUserId !== null &&
      !headers.has("x-user-id")
    ) {
      headers.set("x-user-id", String(resolvedUserId));
    }
    if (
      !nextConfig.skipUserHeader &&
      session?.accessToken &&
      !headers.has("Authorization")
    ) {
      headers.set("Authorization", `Bearer ${session.accessToken}`);
    }

    // FormData 上传时移除 Content-Type，由浏览器/axios 自动补齐 boundary
    if (typeof FormData !== "undefined" && nextConfig.data instanceof FormData) {
      headers.delete("Content-Type");
    }

    nextConfig.headers = headers;

    if (nextConfig.loading) {
      showFullScreenLoading(nextConfig.loadingMessage);
    }

    return nextConfig;
  }

  /**
   * 响应拦截处理：关闭 loading，放行流/无内容响应，校验业务成功标记。
   */
  handleResponse(response: AxiosResponse): unknown {
    const config = (response.config || {}) as HttpRequestConfig;
    this.closeLoading(config);

    if (response.status === HTTP_STATUS_NO_CONTENT) {
      return config.rawResponse ? response : undefined;
    }

    if (
      response.status < HTTP_STATUS_OK ||
      response.status >= 300 ||
      this.shouldBypassBusinessCheck(config)
    ) {
      return config.rawResponse ? response : response.data;
    }

    if (config.hasMessage) {
      return config.rawResponse ? response : response.data;
    }

    if (this.isBusinessSuccess(response.data)) {
      return config.rawResponse
        ? response
        : this.unwrapResponseData(response.data);
    }

    if (!config.silent) {
      this.showErrorMessage(this.getBusinessErrorMessage(response.data));
    }

    if (!config.preserveSessionOnUnauthorized && this.isBusinessUnauthorized(response.data)) {
      this.handleUnauthorized();
    }

    return Promise.reject(
      this.createBusinessError(response, !config.silent),
    );
  }

  /**
   * 响应异常拦截处理：关闭 loading，统一提取错误文案并抛出 ApiError。
   */
  handleError(error: unknown): Promise<never> {
    const axiosError = error as AxiosError<unknown> & {
      config?: HttpRequestConfig;
    };
    const config = axiosError?.config;
    this.closeLoading(config);

    if (axios.isCancel(error) || axiosError?.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    const status = axiosError?.response?.status ?? 0;
    const message = this.getErrorMessage(axiosError);
    const notified = !config?.silent;

    if (notified) {
      this.showErrorMessage(message);
    }

    if (status === HTTP_STATUS_UNAUTHORIZED && !config?.preserveSessionOnUnauthorized) {
      this.handleUnauthorized();
    }

    return Promise.reject(
      new ApiError(message, status, {
        code: axiosError?.code,
        data: axiosError?.response?.data,
        config,
        response: axiosError?.response,
        notified,
      }),
    );
  }

  /**
   * 仅在本次请求开启了 loading 时执行关闭。
   */
  closeLoading(config?: HttpRequestConfig): void {
    if (config?.loading) {
      hideFullScreenLoading();
    }
  }

  /**
   * 二进制下载或流式响应不参与 JSON 业务码判断。
   */
  shouldBypassBusinessCheck(config: HttpRequestConfig = {}): boolean {
    return ["blob", "arraybuffer", "stream"].includes(
      String(config.responseType || ""),
    );
  }

  /**
   * 兼容无业务包装的 REST 响应（数组/实体对象）与 { code, success/successful } 包装响应。
   */
  isBusinessSuccess(data: unknown): boolean {
    if (this.isBusinessFailureCode(data)) {
      return false;
    }

    const successFlag = this.getBusinessSuccessFlag(data);
    if (typeof successFlag === "boolean") {
      return successFlag;
    }

    return true;
  }

  /**
   * 解包统一响应体 { successful, code, message, data }，兼容未包装的直接响应。
   */
  unwrapResponseData(data: unknown): unknown {
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      !("data" in data)
    ) {
      return data;
    }

    if ("code" in data || this.getBusinessSuccessFlag(data) !== undefined) {
      return (data as { data: unknown }).data;
    }

    return data;
  }

  /**
   * 识别 HTTP 200 下包装的业务失败码；无 code 字段的接口保持放行。
   */
  isBusinessFailureCode(data: unknown): boolean {
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      !("code" in data)
    ) {
      return false;
    }

    const code = (data as { code?: unknown }).code;
    if (code === undefined || code === null) {
      return false;
    }

    return !BUSINESS_SUCCESS_CODES.includes(String(code));
  }

  /**
   * 提取后端布尔成功标记：successful / succussful / success。
   */
  getBusinessSuccessFlag(data: unknown): boolean | undefined {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return undefined;
    }

    const record = data as Record<string, unknown>;
    for (const field of ["successful", "succussful", "success"]) {
      if (typeof record[field] === "boolean") {
        return record[field] as boolean;
      }
    }

    return undefined;
  }

  /**
   * 判断业务层是否返回 401 登录失效码。
   */
  isBusinessUnauthorized(data: unknown): boolean {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return false;
    }

    const code = (data as { code?: unknown }).code;
    return String(code ?? "") === BUSINESS_UNAUTHORIZED_CODE;
  }

  /**
   * 提取业务失败提示文案。
   */
  getBusinessErrorMessage(data: unknown): string {
    return this.pickMessage(data) || this.getDefaultErrorMessage();
  }

  /**
   * 提取 HTTP / 网络 / 超时错误提示文案。
   * 优先级：响应体文案（含 FastAPI detail） -> 状态码映射 -> 超时/网络兜底 -> 通用兜底。
   */
  getErrorMessage(error: unknown): string {
    const axiosError = error as AxiosError<unknown>;
    const status = axiosError?.response?.status;

    if (status) {
      return (
        this.pickMessage(axiosError.response?.data) ||
        this.getHttpStatusMessage(status) ||
        this.getDefaultErrorMessage()
      );
    }

    if (
      axiosError?.code === AXIOS_TIMEOUT_CODE ||
      /timeout/i.test(axiosError?.message || "")
    ) {
      return TIMEOUT_ERROR_MESSAGE[this.getCurrentLocale()];
    }

    if (/network error/i.test(axiosError?.message || "")) {
      return NETWORK_ERROR_MESSAGE[this.getCurrentLocale()];
    }

    return this.pickMessage(axiosError) || this.getDefaultErrorMessage();
  }

  /**
   * 获取指定 HTTP 状态码的本地化默认文案。
   */
  getHttpStatusMessage(status: number): string {
    const messageByStatus = HTTP_STATUS_MESSAGE_MAP[status];
    if (!messageByStatus) {
      return "";
    }
    return messageByStatus[this.getCurrentLocale()];
  }

  /**
   * 获取当前应用语言，归一化为 zh-CN / en-US。
   */
  getCurrentLocale(): SupportedLocale {
    return i18n.global.locale.value === "en-US" ? "en-US" : "zh-CN";
  }

  /**
   * 获取通用失败兜底文案。
   */
  getDefaultErrorMessage(): string {
    return DEFAULT_ERROR_MESSAGE[this.getCurrentLocale()];
  }

  /**
   * 从常见响应体字段提取错误消息，兼容 FastAPI detail 与常见网关字段。
   */
  pickMessage(payload: unknown): string {
    if (!payload) {
      return "";
    }

    if (typeof payload === "string") {
      return payload;
    }

    if (typeof payload !== "object") {
      return "";
    }

    const record = payload as Record<string, unknown>;
    const nestedError =
      record.error && typeof record.error === "object"
        ? (record.error as Record<string, unknown>).message
        : undefined;

    for (const candidate of [
      record.detail,
      record.message,
      record.msg,
      record.errorMessage,
      record.error_description,
      nestedError,
    ]) {
      if (typeof candidate === "string" && candidate.trim()) {
        return candidate;
      }
    }

    return "";
  }

  /**
   * 构造业务失败 ApiError 实例。
   */
  createBusinessError(response: AxiosResponse, notified: boolean): ApiError {
    const data = response.data as { code?: string | number } | undefined;
    const error = new ApiError(
      this.getBusinessErrorMessage(response.data),
      response.status,
      {
        code: data?.code,
        data: response.data,
        config: response.config as HttpRequestConfig,
        response,
        notified,
      },
    );
    error.name = "BusinessError";
    return error;
  }

  /**
   * 401 未授权时清理持久化会话（路由跳转由页面 hooks 保留 redirect 参数处理）。
   */
  handleUnauthorized(): void {
    if (typeof window !== "undefined") {
      clearSession();
    }
  }

  /**
   * 统一错误提示出口。
   */
  showErrorMessage(text: string): void {
    showErrorToast(text);
  }
}

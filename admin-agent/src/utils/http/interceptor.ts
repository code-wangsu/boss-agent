import axios, {
  AxiosHeaders,
  type AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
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
} from "./status";
import type { HttpRequestConfig } from "./types";

export type InternalHttpRequestConfig = InternalAxiosRequestConfig &
  HttpRequestConfig;

/**
 * Axios 拦截器封装（参考财务中心实现）：
 * 1. 自动补齐 .env 中的 baseURL、Authorization 与语言头
 * 2. 自动解包 service-agent 的 { successful, code, message, data } 统一响应
 * 3. 统一错误提取、提示与 401 状态清理
 */
export default class Interceptor {
  handleRequest(config: InternalHttpRequestConfig): InternalHttpRequestConfig {
    const nextConfig: InternalHttpRequestConfig = { ...config };
    const headers = AxiosHeaders.from(nextConfig.headers);

    nextConfig.baseURL = config.baseURL || API_BASE;

    if (!headers.has("Accept-Language")) {
      headers.set("Accept-Language", "zh-CN");
    }

    const token = readSession()?.token;
    if (token && !nextConfig.skipAuth && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    if (typeof FormData !== "undefined" && nextConfig.data instanceof FormData) {
      headers.delete("Content-Type");
    }

    nextConfig.headers = headers;

    if (nextConfig.loading) {
      showFullScreenLoading(nextConfig.loadingMessage);
    }

    return nextConfig;
  }

  handleResponse(response: AxiosResponse): unknown {
    const config = (response.config || {}) as HttpRequestConfig;
    this.closeLoading(config);

    if (response.status === HTTP_STATUS_NO_CONTENT) {
      return config.rawResponse ? response : undefined;
    }

    if (
      response.status !== HTTP_STATUS_OK ||
      this.shouldBypassBusinessCheck(config)
    ) {
      return config.rawResponse ? response : response.data;
    }

    if (this.isBusinessSuccess(response.data)) {
      if (config.rawResponse) {
        return response;
      }
      return this.unwrapEnvelope(response.data);
    }

    if (config.hasMessage) {
      return config.rawResponse ? response : response.data;
    }

    if (!config.silent) {
      this.showErrorMessage(this.getBusinessErrorMessage(response.data));
    }

    if (this.isBusinessUnauthorized(response.data)) {
      this.handleUnauthorized();
    }

    return Promise.reject(this.createBusinessError(response, !config.silent));
  }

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

    if (status === HTTP_STATUS_UNAUTHORIZED) {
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

  closeLoading(config?: HttpRequestConfig): void {
    if (config?.loading) {
      hideFullScreenLoading();
    }
  }

  shouldBypassBusinessCheck(config: HttpRequestConfig = {}): boolean {
    return ["blob", "arraybuffer", "stream"].includes(
      String(config.responseType || ""),
    );
  }

  /** 解包 service-agent ApiResponse 包装体中的 data 字段 */
  unwrapEnvelope(payload: unknown): unknown {
    if (
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      "data" in payload &&
      ("successful" in payload || "code" in payload)
    ) {
      return (payload as { data: unknown }).data;
    }
    return payload;
  }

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

  isBusinessUnauthorized(data: unknown): boolean {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return false;
    }
    const code = (data as { code?: unknown }).code;
    return String(code ?? "") === BUSINESS_UNAUTHORIZED_CODE;
  }

  getBusinessErrorMessage(data: unknown): string {
    return this.pickMessage(data) || DEFAULT_ERROR_MESSAGE;
  }

  getErrorMessage(error: unknown): string {
    const axiosError = error as AxiosError<unknown>;
    const status = axiosError?.response?.status;

    if (status) {
      return (
        this.pickMessage(axiosError.response?.data) ||
        HTTP_STATUS_MESSAGE_MAP[status] ||
        DEFAULT_ERROR_MESSAGE
      );
    }

    if (
      axiosError?.code === AXIOS_TIMEOUT_CODE ||
      /timeout/i.test(axiosError?.message || "")
    ) {
      return TIMEOUT_ERROR_MESSAGE;
    }

    if (/network error/i.test(axiosError?.message || "")) {
      return NETWORK_ERROR_MESSAGE;
    }

    return this.pickMessage(axiosError) || DEFAULT_ERROR_MESSAGE;
  }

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
    for (const candidate of [
      record.message,
      record.msg,
      typeof record.detail === "string" ? record.detail : undefined,
      record.errorMessage,
    ]) {
      if (typeof candidate === "string" && candidate.trim()) {
        return candidate;
      }
    }
    return "";
  }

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

  handleUnauthorized(): void {
    clearSession();
  }

  showErrorMessage(text: string): void {
    showErrorToast(text);
  }
}

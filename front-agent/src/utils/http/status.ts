import type { AxiosResponse } from "axios";
import type { HttpRequestConfig } from "./types";

/**
 * HTTP / 业务状态码与错误文案映射。
 * 供 interceptor 统一消费，避免状态码与文案散落在拦截逻辑中。
 */

/** HTTP 成功 */
export const HTTP_STATUS_OK = 200;

/** HTTP 已创建 */
export const HTTP_STATUS_CREATED = 201;

/** HTTP 无内容 */
export const HTTP_STATUS_NO_CONTENT = 204;

/** HTTP 内容未变化 */
export const HTTP_STATUS_NOT_MODIFIED = 304;

/** HTTP 未授权 / 登录失效 */
export const HTTP_STATUS_UNAUTHORIZED = 401;

/** HTTP 禁止访问 */
export const HTTP_STATUS_FORBIDDEN = 403;

/** HTTP 资源不存在 */
export const HTTP_STATUS_NOT_FOUND = 404;

/** HTTP 服务器错误 */
export const HTTP_STATUS_SERVER_ERROR = 500;

/** HTTP 服务不可用 */
export const HTTP_STATUS_SERVICE_UNAVAILABLE = 503;

/** 业务层表示登录失效的错误码 */
export const BUSINESS_UNAUTHORIZED_CODE = "401";

/**
 * 视为业务成功的 code 集合（字符串化后比对）。
 * 无 code 的接口继续按 HTTP 状态兼容。
 */
export const BUSINESS_SUCCESS_CODES = ["0", "200", "success", "SUCCESS"];

/** Axios 超时错误码 */
export const AXIOS_TIMEOUT_CODE = "ECONNABORTED";

export type SupportedLocale = "zh-CN" | "en-US";

/**
 * HTTP 状态码默认提示文案。
 * 优先使用后端返回的错误文案，仅在后端未提供时回退到这里。
 */
export const HTTP_STATUS_MESSAGE_MAP: Record<
  number,
  Record<SupportedLocale, string>
> = {
  [HTTP_STATUS_NOT_MODIFIED]: {
    "zh-CN": "请求内容未变化",
    "en-US": "The requested content has not changed",
  },
  [HTTP_STATUS_UNAUTHORIZED]: {
    "zh-CN": "登录状态已失效，请重新登录",
    "en-US": "Your session has expired. Please sign in again",
  },
  [HTTP_STATUS_FORBIDDEN]: {
    "zh-CN": "当前账号无权限访问该资源",
    "en-US": "You do not have permission to access this resource",
  },
  [HTTP_STATUS_NOT_FOUND]: {
    "zh-CN": "请求的接口不存在",
    "en-US": "The requested API endpoint was not found",
  },
  [HTTP_STATUS_SERVER_ERROR]: {
    "zh-CN": "服务器异常，请稍后重试",
    "en-US": "The server encountered an error. Please try again later",
  },
  [HTTP_STATUS_SERVICE_UNAVAILABLE]: {
    "zh-CN": "服务暂不可用，请稍后重试",
    "en-US": "The service is temporarily unavailable. Please try again later",
  },
};

/** 无明确错误信息时的通用兜底文案 */
export const DEFAULT_ERROR_MESSAGE: Record<SupportedLocale, string> = {
  "zh-CN": "请求失败，请稍后重试",
  "en-US": "Request failed. Please try again later.",
};

/** 网络异常时的兜底文案 */
export const NETWORK_ERROR_MESSAGE: Record<SupportedLocale, string> = {
  "zh-CN": "网络异常，请检查网络连接",
  "en-US": "Network error. Please check your connection.",
};

/** 请求超时时的兜底文案 */
export const TIMEOUT_ERROR_MESSAGE: Record<SupportedLocale, string> = {
  "zh-CN": "请求超时，请稍后重试",
  "en-US": "The request timed out. Please try again later.",
};

export interface ApiErrorMeta {
  code?: string | number;
  data?: unknown;
  config?: HttpRequestConfig;
  response?: AxiosResponse;
  notified?: boolean;
}

/**
 * 统一 API 异常类，保留 status 字段供业务层判断 401 等状态码。
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string | number;
  readonly data?: unknown;
  readonly config?: HttpRequestConfig;
  readonly response?: AxiosResponse;
  notified: boolean;

  constructor(
    message: string,
    status: number,
    meta: ApiErrorMeta = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = meta.code;
    this.data = meta.data;
    this.config = meta.config;
    this.response = meta.response;
    this.notified = Boolean(meta.notified);
  }
}

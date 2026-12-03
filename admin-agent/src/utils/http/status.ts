import type { AxiosResponse } from "axios";
import type { HttpRequestConfig } from "./types";

export const HTTP_STATUS_OK = 200;
export const HTTP_STATUS_NO_CONTENT = 204;
export const HTTP_STATUS_UNAUTHORIZED = 401;
export const HTTP_STATUS_FORBIDDEN = 403;
export const HTTP_STATUS_NOT_FOUND = 404;
export const HTTP_STATUS_SERVER_ERROR = 500;
export const HTTP_STATUS_SERVICE_UNAVAILABLE = 503;

export const BUSINESS_UNAUTHORIZED_CODE = "401";
export const BUSINESS_SUCCESS_CODES = ["0", "200", "success", "SUCCESS"];
export const AXIOS_TIMEOUT_CODE = "ECONNABORTED";

export const HTTP_STATUS_MESSAGE_MAP: Record<number, string> = {
  [HTTP_STATUS_UNAUTHORIZED]: "登录状态已失效，请重新登录",
  [HTTP_STATUS_FORBIDDEN]: "当前账号无权限访问该资源",
  [HTTP_STATUS_NOT_FOUND]: "请求的接口不存在",
  [HTTP_STATUS_SERVER_ERROR]: "服务器异常，请稍后重试",
  [HTTP_STATUS_SERVICE_UNAVAILABLE]: "服务暂不可用，请稍后重试",
};

export const DEFAULT_ERROR_MESSAGE = "请求失败，请稍后重试";
export const NETWORK_ERROR_MESSAGE = "网络异常，请检查网络连接";
export const TIMEOUT_ERROR_MESSAGE = "请求超时，请稍后重试";

export interface ApiErrorMeta {
  code?: string | number;
  data?: unknown;
  config?: HttpRequestConfig;
  response?: AxiosResponse;
  notified?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string | number;
  readonly data?: unknown;
  readonly config?: HttpRequestConfig;
  readonly response?: AxiosResponse;
  notified: boolean;

  constructor(message: string, status: number, meta: ApiErrorMeta = {}) {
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

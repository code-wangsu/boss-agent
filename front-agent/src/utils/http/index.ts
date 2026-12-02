import Request from "./request";

/**
 * 全局 HTTP 请求实例，供业务 API 层统一调用。
 */
const http = new Request();

export { API_BASE, LONG_REQUEST_TIMEOUT, REQUEST_TIMEOUT } from "./env";
export { ApiError } from "./status";
export { default as Interceptor } from "./interceptor";
export { default as Request } from "./request";
export type { HttpRequestConfig } from "./types";

export default http;

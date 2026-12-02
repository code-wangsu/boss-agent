import axios, { type AxiosInstance } from "axios";
import { REQUEST_TIMEOUT } from "./env";
import Interceptor, { type InternalHttpRequestConfig } from "./interceptor";
import type { HttpRequestConfig } from "./types";

/**
 * HTTP 请求封装类：
 * 基于 axios 创建实例，绑定统一拦截器，提供 request/get/post/put/patch/delete 快捷方法。
 */
export default class Request {
  readonly interceptor: Interceptor;
  readonly instance: AxiosInstance;

  constructor(interceptor: Interceptor = new Interceptor()) {
    this.interceptor = interceptor;
    this.instance = axios.create({
      timeout: REQUEST_TIMEOUT,
      withCredentials: true,
      headers: {
        "Content-Type": "application/json;charset=utf-8",
      },
    });

    this.instance.interceptors.request.use(
      (config) =>
        this.interceptor.handleRequest(config as InternalHttpRequestConfig),
      (error) => Promise.reject(error),
    );

    this.instance.interceptors.response.use(
      (response) => this.interceptor.handleResponse(response) as never,
      (error) => this.interceptor.handleError(error),
    );
  }

  /** 通用请求方法 */
  request<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.instance.request(config) as unknown as Promise<T>;
  }

  /** GET 请求快捷方法 */
  get<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({
      ...config,
      method: "GET",
    });
  }

  /** POST 请求快捷方法 */
  post<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({
      ...config,
      method: "POST",
    });
  }

  /** PUT 请求快捷方法 */
  put<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({
      ...config,
      method: "PUT",
    });
  }

  /** PATCH 请求快捷方法 */
  patch<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({
      ...config,
      method: "PATCH",
    });
  }

  /** DELETE 请求快捷方法 */
  delete<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({
      ...config,
      method: "DELETE",
    });
  }
}

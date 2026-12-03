import axios, { type AxiosInstance } from "axios";
import { REQUEST_TIMEOUT } from "./env";
import Interceptor, { type InternalHttpRequestConfig } from "./interceptor";
import type { HttpRequestConfig } from "./types";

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

  request<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.instance.request(config) as unknown as Promise<T>;
  }

  get<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "GET" });
  }

  post<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "POST" });
  }

  put<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "PUT" });
  }

  patch<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "PATCH" });
  }

  delete<T = unknown>(config: HttpRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "DELETE" });
  }
}

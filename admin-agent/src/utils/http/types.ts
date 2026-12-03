import type { AxiosRequestConfig } from "axios";

export interface HttpRequestConfig<D = unknown> extends AxiosRequestConfig<D> {
  /** 是否返回原始 AxiosResponse */
  rawResponse?: boolean;
  /** 是否由调用方自行处理业务失败响应 */
  hasMessage?: boolean;
  /** 是否静默失败，不弹出错误提示 */
  silent?: boolean;
  /** 是否开启全屏 loading */
  loading?: boolean;
  /** 全屏 loading 文案 */
  loadingMessage?: string;
  /** 是否跳过自动附加 Authorization 请求头 */
  skipAuth?: boolean;
}

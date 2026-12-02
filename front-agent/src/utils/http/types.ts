import type { AxiosRequestConfig } from "axios";

/**
 * 扩展 Axios 请求配置，兼容参考项目的业务拦截参数与当前项目用户头参数。
 */
export interface HttpRequestConfig<D = unknown> extends AxiosRequestConfig<D> {
  /** 是否返回原始 AxiosResponse（跳过解包 response.data） */
  rawResponse?: boolean;
  /** 是否由调用方自行处理业务失败响应（拦截器不自动 reject） */
  hasMessage?: boolean;
  /** 是否静默失败，不弹出全局错误提示 */
  silent?: boolean;
  preserveSessionOnUnauthorized?: boolean;
  /** 是否开启全屏 loading 遮罩 */
  loading?: boolean;
  /** 全屏 loading 提示文字 */
  loadingMessage?: string;
  /** 业务请求用户 ID，传入时自动补充 x-user-id 请求头 */
  userId?: number | string;
  /** 是否跳过自动附加 x-user-id 请求头 */
  skipUserHeader?: boolean;
}

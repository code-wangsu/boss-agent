/**
 * 全局请求环境配置统一从 Vite 环境变量（.env）读取。
 */
const rawApiBase = (import.meta.env.VITE_API_BASE || "/api/v1").trim();

/** 接口基础请求路径，去除末尾多余斜杠（保留根路径 "/"） */
export const API_BASE =
  rawApiBase === "/" ? "/" : rawApiBase.replace(/\/+$/, "");

/** 单次请求超时时间（毫秒），未配置时走 30 秒默认值 */
export const REQUEST_TIMEOUT =
  Number(import.meta.env.VITE_REQUEST_TIMEOUT) || 30000;

/** 长耗时请求超时时间（毫秒），未配置时走 60 秒默认值 */
export const LONG_REQUEST_TIMEOUT =
  Number(import.meta.env.VITE_LONG_REQUEST_TIMEOUT) || 60000;

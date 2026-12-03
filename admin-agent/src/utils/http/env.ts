/**
 * 全局请求环境配置统一从 Vite 环境变量（.env）读取。
 */
const rawApiBase = (import.meta.env.VITE_API_BASE || "/api/v1").trim();

export const API_BASE =
  rawApiBase === "/" ? "/" : rawApiBase.replace(/\/+$/, "");

export const REQUEST_TIMEOUT =
  Number(import.meta.env.VITE_REQUEST_TIMEOUT) || 30000;

export const LONG_REQUEST_TIMEOUT =
  Number(import.meta.env.VITE_LONG_REQUEST_TIMEOUT) || 60000;

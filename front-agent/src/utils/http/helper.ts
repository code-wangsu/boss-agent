import { ElLoading, ElMessage } from "element-plus";
import { showLoadingToast, showToast, closeToast } from "vant";
import { preferredPlatform } from "../../configs/platform";
import { HTTP_STATUS_UNAUTHORIZED } from "./status";

let loadingCount = 0;
let activePcLoading: ReturnType<typeof ElLoading.service> | null = null;
let activeMobileToast = false;

/** 判断当前是否处于移动端界面 */
function isMobileContext(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  if (document.querySelector(".mobile-app")) {
    return true;
  }
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return import.meta.env.VITE_PLATFORM === "mobile";
  }
  return preferredPlatform() === "mobile";
}

/**
 * 开启全屏 loading，通过引用计数成对控制并发请求。
 */
export function showFullScreenLoading(text?: string): void {
  loadingCount += 1;
  if (typeof document === "undefined" || loadingCount > 1) {
    return;
  }

  if (isMobileContext()) {
    activeMobileToast = true;
    showLoadingToast({
      message: text || "",
      forbidClick: true,
      duration: 0,
    });
    return;
  }

  activePcLoading = ElLoading.service({
    lock: true,
    text,
    background: "rgba(255, 255, 255, 0.72)",
  });
}

/**
 * 关闭全屏 loading，计数归零时关闭遮罩。
 */
export function hideFullScreenLoading(): void {
  loadingCount = Math.max(loadingCount - 1, 0);
  if (loadingCount > 0) {
    return;
  }

  if (activePcLoading) {
    activePcLoading.close();
    activePcLoading = null;
  }
  if (activeMobileToast) {
    closeToast();
    activeMobileToast = false;
  }
}

/**
 * 重置 loading 状态，供异常恢复或单元测试隔离使用。
 */
export function resetLoadingState(): void {
  loadingCount = 0;
  if (activePcLoading) {
    activePcLoading.close();
    activePcLoading = null;
  }
  if (activeMobileToast) {
    closeToast();
    activeMobileToast = false;
  }
}

/**
 * 按当前端类型弹出错误提示。
 */
export function showErrorToast(message: string): void {
  if (typeof document === "undefined" || !message) {
    return;
  }

  if (isMobileContext()) {
    showToast({ message, position: "top" });
    return;
  }

  ElMessage.error(message);
}

/**
 * 检查 HTTP 响应状态码是否为 401（未授权，需重新登录）。
 */
export function needsReLogin(status?: number): boolean {
  return status === HTTP_STATUS_UNAUTHORIZED;
}

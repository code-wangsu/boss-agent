import { ElLoading, ElMessage } from "element-plus";

let loadingCount = 0;
let activeLoading: ReturnType<typeof ElLoading.service> | null = null;

export function showFullScreenLoading(text?: string): void {
  loadingCount += 1;
  if (typeof document === "undefined" || loadingCount > 1) {
    return;
  }

  activeLoading = ElLoading.service({
    lock: true,
    text: text || "加载中...",
    background: "rgba(255, 255, 255, 0.72)",
  });
}

export function hideFullScreenLoading(): void {
  loadingCount = Math.max(loadingCount - 1, 0);
  if (loadingCount > 0 || !activeLoading) {
    return;
  }
  activeLoading.close();
  activeLoading = null;
}

export function resetLoadingState(): void {
  loadingCount = 0;
  if (activeLoading) {
    activeLoading.close();
    activeLoading = null;
  }
}

export function showErrorToast(message: string): void {
  if (typeof document === "undefined" || !message) {
    return;
  }
  ElMessage.error(message);
}

import type {
  ChatHistory,
  ChatThread,
  InsuranceCategory,
  PlanInterrupt,
  Product,
} from "../types";
import http, { API_BASE, ApiError } from "./http";
import { readSession } from "./auth";

export { API_BASE, ApiError };

interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
}

/** 查询指定页的保险产品，支持按分类筛选 */
export async function listProducts(
  category: InsuranceCategory | "all",
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<ProductPage> {
  const result = await http.get<ProductPage | Product[]>({
    url: "/products",
    params: { page, page_size: pageSize, ...(category === "all" ? {} : { category }) },
    signal,
    silent: true,
    skipUserHeader: true,
  });
  if (!Array.isArray(result)) return result;

  // Older deployments return the complete list.
  const start = (page - 1) * pageSize;
  return {
    items: result.slice(start, start + pageSize),
    total: result.length,
    page,
    page_size: pageSize,
  };
}

/** 将指定保险方案项标记为已投保 */
export function markPlanItemInsured(
  userId: number,
  planId: string,
  itemId: string,
): Promise<unknown> {
  return http.patch<unknown>({
      url: `/insurance-plans/${encodeURIComponent(planId)}/items/${encodeURIComponent(itemId)}/insured`,
      userId,
});
}

/** 获取指定保险方案详情（后台轮询/状态同步失败时不主动弹窗） */
export function getInsurancePlan(
  userId: number,
  planId: string,
): Promise<unknown> {
  return http.get<unknown>({
      url: `/insurance-plans/${encodeURIComponent(planId)}`,
      userId,
  silent: true,
  });
}

/** 获取当前用户的对话线程列表 */
export function listChatThreads(userId: number): Promise<ChatThread[]> {
  return http.get<ChatThread[]>({
    url: "/chat-threads",
    userId,
  });
}

/** 查询指定对话线程详情 */
export function getChatThread(
  userId: number,
  threadId: string,
): Promise<ChatThread> {
  return http.get<ChatThread>({
    url: `/chat-threads/${encodeURIComponent(threadId)}`,
    userId,
    silent: true,
  });
}

/** 创建新的智能顾问对话线程 */
export function createChatThread(
  userId: number,
  title = "新会话",
): Promise<ChatThread> {
    return http.post<ChatThread>({
      url: "/chat-threads",
      userId,
      data: { title },
    });
  }

/** 获取指定对话线程的历史消息与待确认方案中断 */
export function getChatHistory(
    userId: number,
    threadId: string,
  ): Promise<ChatHistory> {
  return http.get<ChatHistory>({
        url: `/chat-threads/${encodeURIComponent(threadId)}/messages`,
        userId,
        silent: true,
  });
}

/** 重命名指定对话线程 */
export function renameChatThread(
  userId: number,
  threadId: string,
  title: string,
): Promise<ChatThread> {
    return http.patch<ChatThread>({
      url: `/chat-threads/${encodeURIComponent(threadId)}`,
      userId,
      data: { title },
    });
  }

/** 删除指定对话线程 */
export async function deleteChatThread(
    userId: number,
    threadId: string,
  ): Promise<void> {
      await http.delete<void>({
        url: `/chat-threads/${encodeURIComponent(threadId)}`,
        userId,
      });
    }

/**
 * 流式对话请求：基于 SSE（ReadableStream）逐块接收模型输出、附加信息与中断事件。
 */
export async function streamChat(
      userId: number,
      threadId: string,
      input: { message?: string; decision?: Record<string, unknown> },
      handlers: {
        onMessage: (chunk: string) => void;
        onAdditionalInfo?: (info: unknown) => void;
        onInterrupt?: (interrupt: PlanInterrupt) => void;
      },
      signal?: AbortSignal,
    ): Promise<void> {
      const accessToken = readSession()?.accessToken;
      const response = await fetch(`${API_BASE}/chat`, {
        signal,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": String(userId),
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ thread_id: threadId, ...input }),
      });
      if (!response.ok || !response.body) {
        const error = await response.json().catch(() => null);
        throw new ApiError(
          error?.detail ?? error?.message ?? "消息发送失败，请稍后重试",
          response.status,
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop() ?? "";
          parts.forEach((eventText) => handleSseEvent(eventText, handlers));
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
          handleSseEvent(buffer, handlers);
        }
      } finally {
        reader.releaseLock();
      }
    }

    function handleSseEvent(
      eventText: string,
      handlers: {
        onMessage: (chunk: string) => void;
        onAdditionalInfo?: (info: unknown) => void;
        onInterrupt?: (interrupt: PlanInterrupt) => void;
      },
    ) {
      const lines = eventText.split(/\r?\n/);
      const event = lines
        .find((line) => line.startsWith("event:"))
        ?.slice(6)
        .trim();
      const data = lines
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");
      if (!data) return;
      if (event === "message") {
        handlers.onMessage(parseSseMessage(data));
        return;
      }
      if (event === "interrupt") {
        const interrupt = parseInterrupt(data);
        if (interrupt) handlers.onInterrupt?.(interrupt);
        return;
      }
      if (event === "additional_info") {
        handlers.onAdditionalInfo?.(parseJsonLike(data) ?? data);
      }
    }

    function parseSseMessage(data: string): string {
      try {
        const value = JSON.parse(data) as unknown;
        return typeof value === "string" ? value : JSON.stringify(value);
      } catch {
        return data;
      }
    }

    function parseInterrupt(data: string): PlanInterrupt | null {
      const parsed = parseJsonLike(data);
      const value = Array.isArray(parsed) ? parsed[0] : parsed;
      if (!value || typeof value !== "object") return null;
      const candidate = value as Partial<PlanInterrupt>;
      if (!("plan" in candidate) || typeof candidate.confirm_info !== "string")
        return null;
      return {
        plan: candidate.plan,
        confirm_info: candidate.confirm_info,
        action: Array.isArray(candidate.action)
          ? candidate.action.filter(
            (item): item is "approve" | "reject" =>
              item === "approve" || item === "reject",
          )
          : ["approve", "reject"],
      };
    }

    function parseJsonLike(data: string): unknown {
      try {
        return JSON.parse(data);
      } catch {
        return null;
      }
    }

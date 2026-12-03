import { ref, onMounted, onUnmounted, watch, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSession } from "./useSession";
import {
  ApiError,
  listChatThreads,
  getChatThread,
  createChatThread,
  getChatHistory,
  renameChatThread,
  deleteChatThread,
  streamChat,
  getInsurancePlan,
} from "../utils/api";
import {
  normalizeAdditionalInfo,
  attachInfoToLastAssistantMessage,
} from "../utils/additionalInfo";
import { collectPlanIds, mergePlanItemStatuses } from "../utils/advisor";
import type { ProductPlanStatus } from "../utils/advisor";
import type { ChatMessage, ChatThread, PlanInterrupt } from "../types";
export function useAdvisor(base: string) {
  const { session, logout } = useSession(),
    router = useRouter(),
    route = useRoute();
  const userId = session.value!.user.id;
  const threads = ref<ChatThread[]>([]),
    activeThreadId = ref<string | null>(null),
    messages = ref<ChatMessage[]>([]),
    input = ref(""),
    loading = ref(true),
    sending = ref(false),
    error = ref(""),
    pendingInterrupt = ref<PlanInterrupt | null>(null),
    statuses = ref<Record<string, ProductPlanStatus>>({});
  let alive = true,
    historyVersion = 0;
  const creating = ref(false);
  const controller = new AbortController();
  onUnmounted(() => {
    alive = false;
    historyVersion++;
    controller.abort();
  });
  function fail(e: unknown) {
    if (!alive) return;
    if (e instanceof ApiError && e.status === 401) {
      logout();
      void router.replace({
        path: base + "/login",
        query: { redirect: route.fullPath },
      });
    } else error.value = e instanceof Error ? e.message : "请求失败，请重试";
  }
  async function openThread(id: string) {
    if (sending.value) return;
    const version = ++historyVersion;
    activeThreadId.value = id;
    loading.value = true;
    error.value = "";
    messages.value = [];
    pendingInterrupt.value = null;
    try {
      const history = await getChatHistory(userId, id);
      if (!alive || version !== historyVersion) return;
      messages.value = history.messages.map((m) => ({
        ...m,
        additionalInfo:
          m.additionalInfo ?? normalizeAdditionalInfo(m.additional_info),
      }));
      pendingInterrupt.value = history.interrupt ?? null;
    } catch (e) {
      if (
        e instanceof ApiError &&
        e.status === 404 &&
        (e.message === "Not Found" ||
          (e.data as { detail?: unknown } | undefined)?.detail === "Not Found")
      ) {
        try {
          await getChatThread(userId, id);
          if (!alive || version !== historyVersion) return;
          messages.value = [];
          pendingInterrupt.value = null;
          return;
        } catch (threadErr) {
          if (version === historyVersion) fail(threadErr);
          return;
        }
      }
      if (version === historyVersion) fail(e);
    } finally {
      if (alive && version === historyVersion) loading.value = false;
    }
  }
  async function createThread() {
    if (sending.value || creating.value) return;
    creating.value = true;
    error.value = "";
    try {
      const t = await createChatThread(userId);
      if (!alive) return;
      historyVersion++;
      threads.value.unshift(t);
      activeThreadId.value = t.id;
      messages.value = [];
      pendingInterrupt.value = null;
      loading.value = false;
    } catch (e) {
      fail(e);
    } finally {
      creating.value = false;
    }
  }
  async function renameThread(id: string, title: string) {
    if (!title.trim() || sending.value) return false;
    try {
      const t = await renameChatThread(userId, id, title.trim());
      if (alive)
        threads.value = threads.value.map((x) => (x.id === id ? t : x));
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }
  async function deleteThread(id: string) {
    if (sending.value) return false;
    try {
      await deleteChatThread(userId, id);
      if (!alive) return false;
      threads.value = threads.value.filter((t) => t.id !== id);
      if (activeThreadId.value === id) {
        historyVersion++;
        activeThreadId.value = null;
        messages.value = [];
        pendingInterrupt.value = null;
        if (threads.value[0]) await openThread(threads.value[0].id);
      }
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }
  async function send(decision?: Record<string, unknown>) {
    const content = input.value.trim();
    if (
      sending.value ||
      creating.value ||
      loading.value ||
      (!content && !decision)
    )
      return;
    error.value = "";
    if (!activeThreadId.value) await createThread();
    if (!activeThreadId.value) return;
    const threadId = activeThreadId.value,
      previousInterrupt = pendingInterrupt.value;
    sending.value = true;
    input.value = "";
    pendingInterrupt.value = null;
    messages.value.push(
      {
        role: "user",
        content: decision
          ? decision.action === "approve"
            ? "确认保存保险方案"
            : "取消保存保险方案"
          : content,
      },
      { role: "assistant", content: "" },
    );
    try {
      await streamChat(
        userId,
        threadId,
        decision ? { decision } : { message: content },
        {
          onMessage(chunk) {
            if (!alive) return;
            const last = messages.value.at(-1);
            if (last?.role === "assistant") last.content += chunk;
          },
          onAdditionalInfo(raw) {
            if (alive)
              messages.value = attachInfoToLastAssistantMessage(
                messages.value,
                normalizeAdditionalInfo(raw),
              );
          },
          onInterrupt(value) {
            if (alive) pendingInterrupt.value = value;
          },
        },
        controller.signal,
      );
      if (alive)
        threads.value = threads.value.map((t) =>
          t.id === threadId && (t.title === "保险咨询" || t.title === "新会话") && content
            ? { ...t, title: content.slice(0, 20) }
            : t,
        );
    } catch (e) {
      fail(e);
      if (alive && decision) pendingInterrupt.value = previousInterrupt;
    } finally {
      if (alive) {
        messages.value = messages.value.filter(
          (m) => m.content || m.additionalInfo?.length,
        );
        sending.value = false;
      }
    }
  }
  const planIds = computed(() =>
    collectPlanIds(messages.value, pendingInterrupt.value).join("|"),
  );
  watch([planIds, sending], async (_, __, cleanup) => {
    let ignore = false;
    cleanup(() => (ignore = true));
    const ids = planIds.value.split("|").filter(Boolean);
    if (!ids.length) {
      statuses.value = {};
      return;
    }
    try {
      const plans = await Promise.all(
        ids.map((id) => getInsurancePlan(userId, id)),
      );
      if (alive && !ignore) statuses.value = mergePlanItemStatuses(plans);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) fail(e);
    }
  });
  onMounted(async () => {
    try {
      const data = await listChatThreads(userId);
      if (!alive) return;
      threads.value = data;
      if (data[0]) await openThread(data[0].id);
      else await createThread();
    } catch (e) {
      fail(e);
    } finally {
      if (alive) loading.value = false;
    }
  });
  return {
    creating,
    threads,
    activeThreadId,
    messages,
    input,
    loading,
    sending,
    error,
    pendingInterrupt,
    statuses,
    openThread,
    createThread,
    renameThread,
    deleteThread,
    send,
  };
}

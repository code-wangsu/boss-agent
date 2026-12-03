// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
const calls = vi.hoisted(() => ({
  create: vi.fn(),
  getThread: vi.fn(),
  getHistory: vi.fn(),
  deleteThread: vi.fn(),
}));
vi.mock("../src/hooks/useSession", () => ({
  useSession: () => ({ session: ref({ user: { id: 1 } }), logout: vi.fn() }),
}));
vi.mock("vue-router", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useRoute: () => ({ fullPath: "/advisor" }),
}));
vi.mock("../src/utils/api", () => ({
  ApiError: class extends Error {
    status: number;
    data?: unknown;
    constructor(message: string, status = 500, options?: { data?: unknown }) {
      super(message);
      this.status = status;
      this.data = options?.data;
    }
  },
  listChatThreads: async () => [
    { id: "existing", title: "会话", created_at: "2026-10-30T13:41:00Z", updated_at: "2026-10-30T13:41:00Z" },
    { id: "second", title: "家庭保险咨询", created_at: "2026-10-30T12:17:00Z", updated_at: "2026-10-30T12:17:00Z" },
  ],
  getChatThread: calls.getThread,
  getChatHistory: calls.getHistory,
  createChatThread: calls.create,
  getInsurancePlan: vi.fn(),
  renameChatThread: vi.fn(),
  deleteChatThread: calls.deleteThread,
  streamChat: vi.fn(),
}));
import { ApiError } from "../src/utils/api";
import { useAdvisor } from "../src/hooks/useAdvisor";

describe("advisor thread CRUD and creation lock", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.getHistory.mockResolvedValue({ messages: [], interrupt: null });
    calls.getThread.mockResolvedValue({ id: "existing", title: "会话" });
    calls.deleteThread.mockResolvedValue(undefined);
  });

  it("deduplicates concurrent create actions and releases the lock", async () => {
    let resolve!: (thread: unknown) => void;
    calls.create.mockReturnValue(new Promise((done) => (resolve = done)));
    let advisor!: ReturnType<typeof useAdvisor>;
    const wrapper = mount(
      defineComponent({
        setup() {
          advisor = useAdvisor("");
          return () => null;
        },
      }),
    );
    await flushPromises();
    const first = advisor.createThread();
    await advisor.createThread();
    expect(calls.create).toHaveBeenCalledTimes(1);
    expect(advisor.creating.value).toBe(true);
    resolve({ id: "new", title: "新会话" });
    await first;
    expect(advisor.creating.value).toBe(false);
    expect(advisor.threads.value.map((thread) => thread.id)).toEqual([
      "new",
      "existing",
      "second",
    ]);
    wrapper.unmount();
  });

  it("falls back to getChatThread when /messages returns 404 Not Found and switches on delete", async () => {
    calls.getHistory.mockRejectedValue(
      new ApiError("Not Found", 404, { data: { detail: "Not Found" } }),
    );
    let advisor!: ReturnType<typeof useAdvisor>;
    const wrapper = mount(
      defineComponent({
        setup() {
          advisor = useAdvisor("");
          return () => null;
        },
      }),
    );
    await flushPromises();
    expect(calls.getThread).toHaveBeenCalledWith(1, "existing");
    expect(advisor.error.value).toBe("");
    expect(advisor.activeThreadId.value).toBe("existing");

    expect(await advisor.deleteThread("existing")).toBe(true);
    expect(calls.deleteThread).toHaveBeenCalledWith(1, "existing");
    expect(advisor.threads.value.map((t) => t.id)).toEqual(["second"]);
    expect(advisor.activeThreadId.value).toBe("second");
    wrapper.unmount();
  });
});

// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { defineComponent, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
const calls = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("../src/hooks/useSession", () => ({
  useSession: () => ({ session: ref({ user: { id: 1 } }), logout: vi.fn() }),
}));
vi.mock("vue-router", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useRoute: () => ({ fullPath: "/advisor" }),
}));
vi.mock("../src/utils/api", () => ({
  ApiError: class extends Error {},
  listChatThreads: async () => [{ id: "existing", title: "会话" }],
  getChatHistory: async () => ({ messages: [], interrupt: null }),
  createChatThread: calls.create,
  getInsurancePlan: vi.fn(),
  renameChatThread: vi.fn(),
  deleteChatThread: vi.fn(),
  streamChat: vi.fn(),
}));
import { useAdvisor } from "../src/hooks/useAdvisor";
describe("advisor creation lock", () => {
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
    ]);
    wrapper.unmount();
  });
});

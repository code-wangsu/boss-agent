import { afterEach, describe, expect, it, vi } from "vitest";
import { streamChat } from "../src/utils/api";

afterEach(() => vi.unstubAllGlobals());

describe("原有聊天流协议", () => {
  it("处理跨网络分块的中文、附加信息与方案中断", async () => {
    const events =
      'event: message\r\ndata: "安心保障"\r\n\r\nevent: additional_info\ndata: {"plan_items":[{"id":"i"}]}\n\nevent: interrupt\ndata: {"plan":{"id":"p"},"confirm_info":"请确认","action":["approve","reject"]}';
    const bytes = new TextEncoder().encode(events);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let offset = 0; offset < bytes.length; offset += 2)
          controller.enqueue(bytes.slice(offset, offset + 2));
        controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response(body));
    vi.stubGlobal("fetch", fetchMock);
    const onMessage = vi.fn(),
      onAdditionalInfo = vi.fn(),
      onInterrupt = vi.fn();
    await streamChat(
      1,
      "thread-1",
      { message: "你好" },
      { onMessage, onAdditionalInfo, onInterrupt },
    );
    expect(onMessage).toHaveBeenCalledWith("安心保障");
    expect(onAdditionalInfo).toHaveBeenCalledWith({
      plan_items: [{ id: "i" }],
    });
    expect(onInterrupt).toHaveBeenCalledWith({
      plan: { id: "p" },
      confirm_info: "请确认",
      action: ["approve", "reject"],
    });
    expect(fetchMock.mock.calls[0][1].headers["x-user-id"]).toBe("1");
    expect(body.locked).toBe(false);
  });
});

// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import MarkdownMessage from "../src/components/shared/MarkdownMessage.vue";
import MessageContent from "../src/components/shared/MessageContent.vue";
import PlanConfirmation from "../src/components/shared/PlanConfirmation.vue";

describe("structured chat regression", () => {
  it("renders safe clickable inline references and matching highlighted paragraphs", async () => {
    const wrapper = mount(MarkdownMessage, {
      props: {
        content: "保障 [source-a]。",
        sourceRefs: [{ sourceId: "source-a", number: 1 }],
      },
    });
    const button = wrapper.find('[data-source-id="source-a"]');
    expect(button.exists()).toBe(true);
    await button.trigger("click");
    expect(wrapper.emitted("sourceClick")?.[0]).toEqual(["source-a"]);
    const highlighted = mount(MarkdownMessage, {
      props: {
        content: "相关内容\n\n其他内容",
        shouldHighlightBlock: (text: string) => text === "相关内容",
      },
    });
    expect(highlighted.find(".is-highlighted").text()).toBe("相关内容");
  });
  it("uses policy snapshots and failed image fallback", async () => {
    const wrapper = mount(MessageContent, {
      props: {
        statuses: {},
        message: {
          role: "assistant",
          content: "",
          additionalInfo: [
            {
              type: "products",
              title: "产品",
              products: [
                {
                  id: "a",
                  name: "医疗产品",
                  image_url: "/bad.png",
                  category: "medical",
                },
              ],
            },
            {
              type: "policies",
              title: "保单",
              policies: [
                {
                  id: "p",
                  policy_snapshot: {
                    product_name: "快保",
                    category: "medical",
                  },
                  coverage_snapshot: { annual_limit: 2000000 },
                  insured_name: "李明",
                },
              ],
            },
          ],
        },
      },
    });
    expect(wrapper.text()).toContain("2,000,000");
    expect(wrapper.text()).toContain("医疗险");
    await wrapper.find("img").trigger("error");
    expect(wrapper.find("img").exists()).toBe(false);
  });
  it("preserves plan budget summary and unknown plan fallback", () => {
    const summary = mount(PlanConfirmation, {
      props: {
        statuses: {},
        interrupt: {
          plan: { name: "家庭计划", annual_premium_budget: 3000, items: [] },
          confirm_info: "确认",
          action: ["approve"],
        },
      },
    });
    expect(summary.text()).toContain("家庭计划");
    expect(summary.text()).toContain("3000");
    const unknown = mount(PlanConfirmation, {
      props: {
        statuses: {},
        interrupt: {
          plan: { custom: "待确认" },
          confirm_info: "确认",
          action: ["approve"],
        },
      },
    });
    expect(unknown.find("pre").text()).toContain("待确认");
  });
  it("sanitizes untrusted HTML and cannot spoof source click events", async () => {
    const wrapper = mount(MarkdownMessage, {
      props: {
        content:
          '<img src=x onerror="alert(1)"><script>alert(1)</script><button data-source-id="bad">fake</button>',
      },
    });
    expect(wrapper.html()).not.toContain("onerror");
    expect(wrapper.find("script").exists()).toBe(false);
    await wrapper.find("button").trigger("click");
    expect(wrapper.emitted("sourceClick")).toBeUndefined();
  });
});

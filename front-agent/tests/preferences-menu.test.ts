// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import AppPreferences from "../src/components/shared/AppPreferences.vue";
describe("appearance menus", () => {
  it("uses custom theme options, saves selection, closes on Escape and outside click", async () => {
    const wrapper = mount(AppPreferences, {
      attachTo: document.body,
      global: { plugins: [createPinia()] },
    });
    const trigger = wrapper.get('button[aria-label="主题"]');
    await trigger.trigger("click");
    const purple = wrapper
      .findAll('[role="menuitemradio"]')
      .find((x) => x.text().includes("炫酷紫"))!;
    expect(purple.exists()).toBe(true);
    await purple.trigger("click");
    expect(trigger.text()).toContain("炫酷紫");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    await trigger.trigger("click");
    await wrapper.trigger("keydown", { key: "Escape" });
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    await trigger.trigger("click");
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    wrapper.unmount();
  });
});

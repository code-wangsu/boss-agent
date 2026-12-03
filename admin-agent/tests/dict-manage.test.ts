import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import ElementPlus from "element-plus";

const dicApiMocks = vi.hoisted(() => ({
  getDictTypes: vi.fn(),
  getDictItems: vi.fn(),
  getDictOptions: vi.fn(),
  createDictType: vi.fn(),
  updateDictType: vi.fn(),
  deleteDictType: vi.fn(),
  createDictItem: vi.fn(),
  updateDictItem: vi.fn(),
  deleteDictItem: vi.fn(),
}));

vi.mock("@/api/dic", () => dicApiMocks);

import DictManagePage from "@/pages/system/DictManagePage.vue";

describe("DictManagePage", () => {
  it("loads dict types from backend and fetches items for active dict code", async () => {
    dicApiMocks.getDictTypes.mockResolvedValue([
      {
        id: 1,
        code: "product_category",
        name: "保险产品分类",
        status: "enabled",
        remark: null,
      },
      {
        id: 2,
        code: "product_status",
        name: "产品上架状态",
        status: "enabled",
        remark: null,
      },
    ]);
    dicApiMocks.getDictItems.mockResolvedValue({
      items: [
        {
          id: 10,
          dict_code: "product_category",
          label: "医疗险",
          value: "medical",
          tag_type: "primary",
          sort: 1,
          status: "enabled",
          remark: "百万医疗",
        },
      ],
      total: 1,
      page: 1,
      page_size: 20,
    });

    const wrapper = mount(DictManagePage, {
      global: {
        plugins: [ElementPlus],
      },
    });
    await flushPromises();

    expect(dicApiMocks.getDictTypes).toHaveBeenCalledTimes(1);
    expect(dicApiMocks.getDictItems).toHaveBeenCalledWith(
      expect.objectContaining({ dict_code: "product_category" }),
    );
    expect(wrapper.text()).toContain("保险产品分类");
    expect(wrapper.text()).toContain("医疗险");
    expect(wrapper.text()).toContain("medical");

    wrapper.unmount();
  });
});

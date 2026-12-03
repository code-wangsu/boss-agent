import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import ElementPlus from "element-plus";

const apiMocks = vi.hoisted(() => ({
  getProductList: vi.fn(),
  patchProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

vi.mock("@/api/product", () => ({
  getProductList: apiMocks.getProductList,
  patchProduct: apiMocks.patchProduct,
  deleteProduct: apiMocks.deleteProduct,
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
}));

vi.mock("@/api/dic", () => ({
  getDictOptions: vi.fn().mockResolvedValue([]),
}));

import ProductListPage from "@/pages/product/ProductListPage.vue";

describe("ProductListPage", () => {
  it("loads products on mount and renders table rows", async () => {
    apiMocks.getProductList.mockResolvedValue({
      items: [
        {
          id: 1,
          name: "安心百万医疗险",
          clause_name: "安心百万医疗险条款.pdf",
          category: "medical",
          insurer: "众安保险",
          image_url: null,
          description: "住院医疗保障",
          min_premium: "255.00",
          max_premium: "1420.00",
          target_group: "30天-70周岁",
          highlights: ["百万医疗", "保证续保"],
          status: "active",
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
    });

    const wrapper = mount(ProductListPage, {
      global: {
        plugins: [ElementPlus],
      },
    });
    await flushPromises();

    expect(apiMocks.getProductList).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain("安心百万医疗险");
    expect(wrapper.text()).toContain("众安保险");
    expect(wrapper.text()).toContain("共 1 款产品");

    await wrapper.find(".app-create-button").trigger("click");
    await flushPromises();
    expect(document.body.textContent).toContain("新增保险产品");
    expect(document.body.textContent).toContain("上传图片到 COS");
    wrapper.unmount();
  });
});

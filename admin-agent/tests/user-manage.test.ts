import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import ElementPlus from "element-plus";

const userApiMocks = vi.hoisted(() => ({
  getUserList: vi.fn(),
  getUserDetail: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  patchUser: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock("@/api/user", () => userApiMocks);
vi.mock("@/api/dic", () => ({
  getDictOptions: vi.fn().mockResolvedValue([]),
}));

import UserManagePage from "@/pages/system/UserManagePage.vue";

describe("UserManagePage", () => {
  it("loads users from backend and renders table rows", async () => {
    userApiMocks.getUserList.mockResolvedValue({
      items: [
        {
          id: 1,
          username: "admin",
          email: "admin@anxinbao.local",
          display_name: "系统管理员",
          status: "active",
          created_at: "2026-12-01T09:00:00",
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
    });

    const wrapper = mount(UserManagePage, {
      global: {
        plugins: [ElementPlus],
      },
    });
    await flushPromises();

    expect(userApiMocks.getUserList).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain("admin");
    expect(wrapper.text()).toContain("系统管理员");
    expect(wrapper.text()).toContain("共 1 位用户");

    wrapper.unmount();
  });
});

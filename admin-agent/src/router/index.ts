import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import AdminLayout from "@/layouts/AdminLayout.vue";
import { useUserStore } from "@/stores/user";
import { pinia } from "@/stores";

export const adminRoutes: RouteRecordRaw[] = [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/pages/login/LoginPage.vue"),
    meta: { title: "管理员登录", public: true },
  },
  {
    path: "/",
    component: AdminLayout,
    redirect: "/product/list",
    children: [
      {
        path: "system/files",
        name: "SystemFiles",
        component: () => import("@/pages/system/FileManagePage.vue"),
        meta: { title: "文件管理", group: "系统管理" },
      },
      {
        path: "system/users",
        name: "SystemUsers",
        component: () => import("@/pages/system/UserManagePage.vue"),
        meta: { title: "用户管理", group: "系统管理" },
      },
      {
        path: "system/dicts",
        name: "SystemDicts",
        component: () => import("@/pages/system/DictManagePage.vue"),
        meta: { title: "字典管理", group: "系统管理" },
      },
      {
        path: "system/roles",
        name: "SystemRoles",
        component: () => import("@/pages/system/RoleManagePage.vue"),
        meta: { title: "角色管理", group: "系统管理" },
      },
      {
        path: "product/list",
        name: "ProductList",
        component: () => import("@/pages/product/ProductListPage.vue"),
        meta: { title: "产品列表", group: "产品管理" },
      },
    ],
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/product/list",
  },
];

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: adminRoutes,
});

router.beforeEach((to) => {
  const userStore = useUserStore(pinia);
  if (!to.meta.public && !userStore.isAuthenticated) {
    return {
      path: "/login",
      query: { redirect: to.fullPath },
    };
  }
  if (to.path === "/login" && userStore.isAuthenticated) {
    return "/product/list";
  }
  return true;
});

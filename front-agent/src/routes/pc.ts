import type { RouteRecordRaw } from "vue-router";
export const pcRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    component: () => import("../layouts/PcLayout.vue"),
    children: [
      {
        path: "login",
        component: () => import("../pages/AuthPage.vue"),
        meta: { requiresAuth: false },
      },
      {
        path: "",
        component: () => import("../pages/pc/HomePage.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "advisor",
        component: () => import("../pages/pc/AdvisorPage.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "apply",
        component: () => import("../pages/pc/ApplicationPage.vue"),
        meta: { requiresAuth: true },
      },
    ],
  },
];

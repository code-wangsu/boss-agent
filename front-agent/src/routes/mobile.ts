import type { RouteRecordRaw } from "vue-router";
export const mobileRoutes: RouteRecordRaw[] = [
  {
    path: "/m",
    component: () => import("../layouts/MobileLayout.vue"),
    children: [
      { path: "login", component: () => import("../pages/AuthPage.vue") },
      { path: "", component: () => import("../pages/mobile/HomePage.vue") },
      {
        path: "advisor",
        component: () => import("../pages/mobile/AdvisorPage.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "apply",
        component: () => import("../pages/mobile/ApplicationPage.vue"),
        meta: { requiresAuth: true },
      },
    ],
  },
];

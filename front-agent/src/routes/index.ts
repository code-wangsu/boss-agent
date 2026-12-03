import { createRouter, createWebHistory } from "vue-router";
import { pcRoutes } from "./pc";
import { mobileRoutes } from "./mobile";
import { preferredPlatform } from "../configs/platform";
import { protectedDestination } from "../utils/navigation";
import { useSessionStore } from "../stores/session";
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...pcRoutes,
    ...mobileRoutes,
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
  scrollBehavior(to) {
    return to.hash ? { el: to.hash } : { top: 0 };
  },
});
router.beforeEach((to, from) => {
  if (
    !from.matched.length &&
    preferredPlatform() === "mobile" &&
    ["/", "/advisor", "/apply", "/login"].includes(to.path)
  )
    return {
      path: to.path === "/" ? "/m" : "/m" + to.path,
      query: to.query,
      hash: to.hash,
    };
  if (to.meta.requiresAuth !== false)
    return (
      protectedDestination(to.fullPath, useSessionStore().isAuthenticated) ?? true
    );
});

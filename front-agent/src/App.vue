<script setup lang="ts">
import { onMounted, onUnmounted, watch } from "vue";
import { useRouter } from "vue-router";
import { MOBILE_BREAKPOINT, preferredPlatform } from "./configs/platform";
import { useSessionStore } from "./stores/session";
import { protectedDestination } from "./utils/navigation";

const router = useRouter();
const sessionStore = useSessionStore();
const viewport = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

function syncHomeLayout() {
  const { path, query, hash } = router.currentRoute.value;
  if (path !== "/" && path !== "/m") return;

  const target = preferredPlatform() === "mobile" ? "/m" : "/";
  if (path !== target) void router.replace({ path: target, query, hash });
}

watch(
  () => sessionStore.expired,
  (expired) => {
    if (!expired) return;
    const current = router.currentRoute.value;
    if (!current.matched.length || current.meta.requiresAuth === false) return;
    const target = protectedDestination(current.fullPath, false);
    if (target) void router.replace(target);
  },
);

onMounted(() => viewport.addEventListener("change", syncHomeLayout));
onUnmounted(() => viewport.removeEventListener("change", syncHomeLayout));
</script>

<template><RouterView /></template>

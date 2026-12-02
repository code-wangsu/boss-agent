<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { MOBILE_BREAKPOINT, preferredPlatform } from "./configs/platform";

const router = useRouter();
const viewport = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

function syncHomeLayout() {
  const { path, query, hash } = router.currentRoute.value;
  if (path !== "/" && path !== "/m") return;

  const target = preferredPlatform() === "mobile" ? "/m" : "/";
  if (path !== target) void router.replace({ path: target, query, hash });
}

onMounted(() => viewport.addEventListener("change", syncHomeLayout));
onUnmounted(() => viewport.removeEventListener("change", syncHomeLayout));
</script>

<template><RouterView /></template>

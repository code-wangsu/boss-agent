<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
defineProps<{ subtitle?: string }>();
const route = useRoute();
const home = computed(() =>
  route.path === "/m" || route.path.startsWith("/m/") ? "/m" : "/",
);
</script>
<template>
  <RouterLink class="brand" :to="home">
    <span class="brand__mark" aria-hidden="true">
      <svg viewBox="0 0 42 46" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M21 3 37 9v13c0 10-7 17-16 21C12 39 5 32 5 22V9L21 3Z"
          fill="currentColor"
          opacity=".13"
        />
        <path
          d="M21 5 35 10.5V22c0 8.7-5.8 14.8-14 18.8C12.8 36.8 7 30.7 7 22V10.5L21 5Z"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <path
          d="m14 22 5 5 10-11"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
    <span
      ><strong>{{ $t("common.brand") }}</strong
      ><small>{{ subtitle || $t("common.platform") }}</small></span
    >
  </RouterLink>
</template>

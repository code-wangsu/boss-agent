<script setup lang="ts">
import { computed } from "vue";
import { ElConfigProvider } from "element-plus";
import zhCn from "element-plus/es/locale/lang/zh-cn";
import en from "element-plus/es/locale/lang/en";
import { usePreferencesStore } from "../stores/preferences";
import "element-plus/dist/index.css";
import "../styles/pc.css";
const preferences = usePreferencesStore();
const locale = computed(() => (preferences.locale === "zh-CN" ? zhCn : en));
</script>
<template>
  <ElConfigProvider :locale="locale"
    ><div class="pc-app">
      <RouterView v-slot="{ Component, route }"
        ><Transition name="page" mode="out-in"
          ><component :is="Component" :key="route.path" /></Transition
      ></RouterView></div
  ></ElConfigProvider>
</template>

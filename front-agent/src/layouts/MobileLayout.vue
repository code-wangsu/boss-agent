<script setup lang="ts">
import { watch } from "vue";
import { Locale } from "vant";
import zhCN from "vant/es/locale/lang/zh-CN";
import enUS from "vant/es/locale/lang/en-US";
import { usePreferencesStore } from "../stores/preferences";
import "vant/lib/index.css";
import "../styles/mobile.css";
const preferences = usePreferencesStore();
watch(
  () => preferences.locale,
  (locale) => Locale.use(locale, locale === "zh-CN" ? zhCN : enUS),
  { immediate: true },
);
</script>
<template>
  <div class="mobile-app">
    <RouterView v-slot="{ Component, route }"
      ><Transition name="page" mode="out-in"
        ><component :is="Component" :key="route.path" /></Transition
    ></RouterView>
  </div>
</template>

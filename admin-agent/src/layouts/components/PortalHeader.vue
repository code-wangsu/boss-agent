<script setup lang="ts">
import { computed, shallowRef } from "vue";
import { useRoute, useRouter } from "vue-router";
import { FullScreen, Management } from "@element-plus/icons-vue";
import ThemePicker from "./ThemePicker.vue";
import UserMenu from "./UserMenu.vue";

defineOptions({ name: "PortalHeader" });

const route = useRoute();
const router = useRouter();
const isFullscreen = shallowRef(false);

const groupTitle = computed(() => String(route.meta.group || ""));
const pageTitle = computed(() => String(route.meta.title || ""));

function goHome() {
  void router.push("/product/list");
}

async function toggleFullscreen() {
  if (typeof document === "undefined") {
    return;
  }
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen().catch(() => undefined);
    isFullscreen.value = true;
  } else {
    await document.exitFullscreen().catch(() => undefined);
    isFullscreen.value = false;
  }
}
</script>

<template>
  <header class="portal-header">
    <div class="portal-header__brand" @click="goHome">
      <div class="portal-header__brand-mark">
        <el-icon class="portal-header__brand-icon" :size="18">
          <Management />
        </el-icon>
      </div>
      <div class="portal-header__brand-text">
        <span class="portal-header__logo">安心保管理中心</span>
        <span class="portal-header__en">INSURANCE ADMIN</span>
      </div>
    </div>

    <div class="portal-header__breadcrumb">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item v-if="groupTitle">{{ groupTitle }}</el-breadcrumb-item>
        <el-breadcrumb-item v-if="pageTitle">{{ pageTitle }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <div class="portal-header__right">
      <ThemePicker />
      <button
        type="button"
        class="app-header-action"
        :class="{ 'is-active': isFullscreen }"
        title="全屏切换"
        aria-label="全屏切换"
        @click="toggleFullscreen"
      >
        <el-icon><FullScreen /></el-icon>
      </button>
      <div class="portal-header__divider" aria-hidden="true" />
      <UserMenu />
    </div>
  </header>
</template>

<style scoped lang="scss">
.portal-header {
  --header-ink: #f2f7fb;
  --header-muted: #8aa4b6;
  --header-line: rgba(255, 255, 255, 0.1);
  --header-glass: rgba(255, 255, 255, 0.06);
  --header-accent: var(--app-shell-accent);

  position: relative;
  z-index: 100;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: var(--app-header-height);
  padding: 0 $spacing-5;
  background: linear-gradient(
    180deg,
    var(--app-shell-header-start) 0%,
    var(--app-shell-header-end) 100%
  );
  border-bottom: 1px solid var(--app-shell-border);
  box-shadow: 0 8px 24px rgba(4, 18, 28, 0.28);

  &::after {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 2px;
    content: "";
    background: linear-gradient(
      90deg,
      var(--header-accent) 0%,
      color-mix(in srgb, var(--header-accent) 38%, transparent) 28%,
      transparent 62%
    );
    pointer-events: none;
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    min-width: 0;
    padding: 4px 10px 4px 4px;
    border-radius: 10px;
    cursor: pointer;
    transition: background-color 0.18s ease;

    &:hover {
      background: var(--header-glass);
    }
  }

  &__brand-mark {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    background: linear-gradient(
      145deg,
      color-mix(in srgb, var(--header-accent) 30%, transparent),
      color-mix(in srgb, var(--header-accent) 16%, transparent)
    );
    border: 1px solid color-mix(in srgb, var(--header-accent) 48%, transparent);
    border-radius: 9px;
    box-shadow: 0 4px 12px color-mix(in srgb, var(--header-accent) 20%, transparent);
  }

  &__brand-icon {
    color: color-mix(in srgb, var(--header-accent) 72%, white);
  }

  &__brand-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  &__logo {
    color: var(--header-ink);
    font-size: $font-size-lg;
    font-weight: 700;
    letter-spacing: 0.04em;
    line-height: 1.2;
  }

  &__en {
    color: var(--header-muted);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    line-height: 1.2;
  }

  &__breadcrumb {
    margin-left: $spacing-6;

    :deep(.el-breadcrumb__inner) {
      color: var(--header-muted);
      font-size: $font-size-sm;
    }

    :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
      color: var(--header-ink);
      font-weight: 600;
    }

    :deep(.el-breadcrumb__separator) {
      color: var(--header-muted);
    }
  }

  &__right {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    margin-left: auto;
  }

  &__divider {
    width: 1px;
    height: 20px;
    margin: 0 $spacing-1;
    background: var(--header-line);
  }

  :deep(.app-header-action) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    color: var(--header-muted);
    cursor: pointer;
    background: var(--header-glass);
    border: 1px solid var(--header-line);
    border-radius: 9px;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      border-color 0.18s ease;

    .el-icon {
      font-size: 16px;
    }

    &:hover,
    &.is-active {
      color: #fff;
      background: color-mix(in srgb, var(--header-accent) 26%, transparent);
      border-color: color-mix(in srgb, var(--header-accent) 54%, transparent);
    }
  }
}
</style>

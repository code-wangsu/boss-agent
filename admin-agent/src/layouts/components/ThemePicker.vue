<script setup lang="ts">
import { Brush } from "@element-plus/icons-vue";
import { useAppStore } from "@/stores/app";
import type { AdminThemeName } from "@/types/menu";

defineOptions({ name: "ThemePicker" });

const appStore = useAppStore();

const themes: Array<{ key: AdminThemeName; label: string; color: string }> = [
  { key: "light-blue", label: "浅蓝标准（默认）", color: "#5b9de2" },
  { key: "omp-blue", label: "运营蓝", color: "#3a64e6" },
  { key: "mint-green", label: "薄荷绿", color: "#56b88a" },
  { key: "qin-purple", label: "浅雅紫", color: "#a48ce6" },
];
</script>

<template>
  <el-dropdown trigger="click" @command="appStore.setTheme">
    <button
      type="button"
      class="app-header-action"
      title="切换主题配色"
      aria-label="切换主题配色"
    >
      <el-icon><Brush /></el-icon>
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="item in themes"
          :key="item.key"
          :command="item.key"
        >
          <span class="theme-option">
            <span
              class="theme-option__dot"
              :style="{ backgroundColor: item.color }"
            />
            <span class="theme-option__label">{{ item.label }}</span>
            <span
              v-if="appStore.theme === item.key"
              class="theme-option__check"
            >
              ✓
            </span>
          </span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<style scoped lang="scss">
.theme-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 148px;

  &__dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  &__label {
    flex: 1;
    font-size: var(--app-font-xs);
  }

  &__check {
    color: var(--app-primary);
    font-weight: 700;
  }
}
</style>

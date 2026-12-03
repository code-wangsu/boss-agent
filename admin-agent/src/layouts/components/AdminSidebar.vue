<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Expand, Fold } from "@element-plus/icons-vue";
import type { MenuItem } from "@/types/menu";
import SidebarMenuItem from "./SidebarMenuItem.vue";

defineOptions({ name: "AdminSidebar" });

interface Props {
  menus: MenuItem[];
  collapsed?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
});

const emit = defineEmits<{
  toggle: [];
}>();

const route = useRoute();

const activeMenuPath = computed(() => route.path);
const defaultOpeneds = computed(() =>
  props.menus.filter((item) => item.children?.length).map((item) => item.key),
);
</script>

<template>
  <aside class="admin-sidebar" :class="{ 'is-collapsed': props.collapsed }">
    <div class="admin-sidebar__brand">
      <div class="admin-sidebar__mark" aria-hidden="true">保</div>
      <div v-if="!props.collapsed" class="admin-sidebar__titles">
        <div class="admin-sidebar__title">业务管理台</div>
        <div class="admin-sidebar__sub">SYSTEM &amp; PRODUCTS</div>
      </div>
      <button
        type="button"
        class="admin-sidebar__toggle"
        :title="props.collapsed ? '展开侧边栏' : '折叠侧边栏'"
        aria-label="切换侧边栏"
        @click="emit('toggle')"
      >
        <el-icon><component :is="props.collapsed ? Expand : Fold" /></el-icon>
      </button>
    </div>

    <div class="admin-sidebar__menu">
      <el-menu
        :default-active="activeMenuPath"
        :default-openeds="defaultOpeneds"
        :collapse="props.collapsed"
        :collapse-transition="false"
        :router="true"
        class="admin-sidebar__menu-inner"
      >
        <SidebarMenuItem
          v-for="item in props.menus"
          :key="item.key"
          :item="item"
          :collapsed="props.collapsed"
        />
      </el-menu>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.admin-sidebar {
  --sidebar-ink: #e8f1f6;
  --sidebar-muted: #8aa4b6;
  --sidebar-line: rgba(255, 255, 255, 0.08);
  --sidebar-accent: var(--app-shell-accent);
  --sidebar-active: color-mix(in srgb, var(--sidebar-accent) 68%, white);

  display: flex;
  flex-direction: column;
  width: var(--app-sidebar-width);
  align-self: stretch;
  flex-shrink: 0;
  min-height: 0;
  overflow: hidden;
  background: linear-gradient(
    180deg,
    var(--app-shell-sidebar-start) 0%,
    var(--app-shell-sidebar-end) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  box-shadow:
    0 1px 2px rgba(4, 18, 28, 0.12),
    0 14px 36px rgba(4, 18, 28, 0.22);
  transition: width 0.26s ease;

  &.is-collapsed {
    width: var(--app-sidebar-width-collapsed);

    .admin-sidebar__brand {
      flex-direction: column;
      gap: $spacing-2;
      padding: $spacing-3 $spacing-2;
    }

    .admin-sidebar__mark {
      width: 34px;
      height: 34px;
      font-size: $font-size-base;
    }

    .admin-sidebar__menu {
      padding: 8px 0;
    }

    .admin-sidebar__menu-inner {
      :deep(.el-sub-menu__title),
      :deep(.el-menu-item) {
        justify-content: center;
        padding: 0 !important;
        border-left-width: 0;
      }

      :deep(.el-icon) {
        margin-right: 0 !important;
      }

      :deep(.el-sub-menu__icon-arrow) {
        display: none;
      }
    }
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    padding: $spacing-3 $spacing-3 $spacing-3 $spacing-4;
    border-bottom: 1px solid var(--sidebar-line);
    flex-shrink: 0;
  }

  &__mark {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    color: #fff;
    font-size: var(--app-font-lg);
    font-weight: 700;
    background: linear-gradient(
      145deg,
      var(--app-primary) 0%,
      var(--app-primary-strong) 100%
    );
    border-radius: 10px;
    box-shadow: 0 6px 14px color-mix(in srgb, var(--sidebar-accent) 30%, transparent);
  }

  &__titles {
    min-width: 0;
    flex: 1;
  }

  &__title {
    color: var(--sidebar-ink);
    font-size: var(--app-font-menu-title);
    font-weight: 600;
    line-height: $line-height-tight;
  }

  &__sub {
    margin-top: 3px;
    color: var(--sidebar-muted);
    font-size: var(--app-font-menu-sub-title);
    letter-spacing: 0.04em;
  }

  &__toggle {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    color: var(--sidebar-muted);
    cursor: pointer;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--sidebar-line);
    border-radius: 8px;
    transition:
      color 0.15s ease,
      background-color 0.15s ease;

    &:hover {
      color: #fff;
      background: color-mix(in srgb, var(--sidebar-accent) 20%, transparent);
    }
  }

  &__menu {
    flex: 1;
    min-width: 0;
    min-height: 0;
    padding: 12px 8px;
    overflow-x: hidden;
    overflow-y: auto;
  }

  &__menu-inner {
    width: 100%;
    border-right: 0;
    background: transparent;
    --el-menu-bg-color: transparent;
    --el-menu-hover-bg-color: rgba(255, 255, 255, 0.1);
    --el-menu-text-color: #cbdbe6;
    --el-menu-active-color: var(--sidebar-active);
    --el-menu-item-height: #{$menu-item-height};

    :deep(.el-menu) {
      border-right: 0;
      background: transparent;
    }

    :deep(.el-sub-menu__title),
    :deep(.el-menu-item) {
      height: $menu-item-height;
      margin-bottom: $spacing-1;
      padding-left: 12px !important;
      padding-right: 12px !important;
      border-radius: $menu-item-radius;
      color: #cbdbe6;
      font-size: var(--app-font-menu);
      font-weight: 500;
      border-left: 3px solid transparent;
    }

    :deep(.el-menu-item:hover),
    :deep(.el-sub-menu__title:hover) {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
    }

    :deep(.el-menu-item.is-active) {
      color: var(--sidebar-active);
      background: color-mix(in srgb, var(--sidebar-accent) 20%, transparent);
      border-left-color: var(--sidebar-accent);
    }

    :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
      color: var(--sidebar-active);
    }

    :deep(.el-icon) {
      width: 18px;
      height: 18px;
      margin-right: 8px;
      font-size: var(--app-font-menu-icon);
      color: #7f9eb5;
    }

    :deep(.el-menu-item.is-active .el-icon),
    :deep(.el-sub-menu.is-active > .el-sub-menu__title .el-icon) {
      color: var(--sidebar-active);
    }

    :deep(.el-menu--inline .el-menu-item) {
      padding-left: 36px !important;
      font-size: var(--app-font-menu-sub);
    }
  }
}
</style>

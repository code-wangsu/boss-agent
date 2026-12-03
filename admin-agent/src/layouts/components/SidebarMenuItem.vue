<script setup lang="ts">
import { computed, type Component } from "vue";
import {
  Avatar,
  Collection,
  Document,
  FolderOpened,
  Goods,
  Setting,
  Tickets,
  User,
} from "@element-plus/icons-vue";
import type { MenuItem } from "@/types/menu";

defineOptions({ name: "SidebarMenuItem" });

interface Props {
  item: MenuItem;
  collapsed?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
});

const ICON_MAP: Record<string, Component> = {
  Setting,
  FolderOpened,
  User,
  Collection,
  Avatar,
  Goods,
  Tickets,
  Document,
};

const hasChildren = computed(
  () => Array.isArray(props.item.children) && props.item.children.length > 0,
);

const resolvedIcon = computed(() => {
  if (props.item.icon && ICON_MAP[props.item.icon]) {
    return ICON_MAP[props.item.icon];
  }
  return hasChildren.value ? FolderOpened : Document;
});
</script>

<template>
  <el-sub-menu
    v-if="hasChildren"
    :index="props.item.key"
    popper-class="admin-sidebar-popper"
  >
    <template #title>
      <el-icon><component :is="resolvedIcon" /></el-icon>
      <span v-if="!props.collapsed" class="sidebar-menu-item__label">
        {{ props.item.label }}
      </span>
    </template>

    <SidebarMenuItem
      v-for="child in props.item.children"
      :key="child.key"
      :item="child"
      :collapsed="props.collapsed"
    />
  </el-sub-menu>

  <el-menu-item v-else-if="props.item.path" :index="props.item.path">
    <el-icon><component :is="resolvedIcon" /></el-icon>
    <template #title>
      <span class="sidebar-menu-item__label">{{ props.item.label }}</span>
    </template>
  </el-menu-item>
</template>

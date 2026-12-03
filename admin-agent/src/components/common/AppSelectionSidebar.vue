<script setup lang="ts">
defineOptions({ name: "AppSelectionSidebar" });

export interface SelectionItem {
  key: string;
  label: string;
  subLabel?: string;
}

const model = defineModel<string>({ default: "" });

interface Props {
  title?: string;
  items: SelectionItem[];
}

const props = withDefaults(defineProps<Props>(), {
  title: "分类导航",
});
</script>

<template>
  <aside class="app-selection-sidebar">
    <div class="app-selection-sidebar__header">
      <span class="app-selection-sidebar__title">{{ props.title }}</span>
      <slot name="header-action" />
    </div>
    <ul class="app-selection-sidebar__list">
      <li v-for="item in props.items" :key="item.key">
        <button
          type="button"
          class="app-selection-sidebar__item"
          :class="{ 'is-active': model === item.key }"
          @click="model = item.key"
        >
          <span class="app-selection-sidebar__label">{{ item.label }}</span>
          <span v-if="item.subLabel" class="app-selection-sidebar__sub">{{
            item.subLabel
          }}</span>
        </button>
      </li>
    </ul>
  </aside>
</template>

<style scoped lang="scss">
.app-selection-sidebar {
  display: flex;
  flex-direction: column;
  width: 224px;
  flex-shrink: 0;
  min-height: 0;
  border: 1px solid var(--app-card-border);
  border-radius: var(--app-radius-card);
  background: var(--app-card-bg);
  box-shadow: var(--app-shadow-card);
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--app-space-3) var(--app-space-4);
    border-bottom: 1px solid var(--app-card-border);
    background: var(--app-table-header-bg);
  }

  &__title {
    color: var(--app-table-header-text);
    font-size: var(--app-font-sm);
    font-weight: 600;
  }

  &__list {
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: var(--app-space-2);
    list-style: none;
    overflow-y: auto;
  }

  &__item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    padding: 9px 12px;
    margin-bottom: 4px;
    border: 1px solid transparent;
    border-radius: $radius-md;
    background: transparent;
    color: var(--app-text-main);
    text-align: left;
    cursor: pointer;
    transition:
      background-color 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;

    &:hover {
      background: color-mix(in srgb, var(--app-primary) 7%, white);
    }

    &.is-active {
      border-color: color-mix(in srgb, var(--app-primary) 26%, transparent);
      background: color-mix(in srgb, var(--app-primary) 12%, white);
      color: var(--app-primary-strong);
    }
  }

  &__label {
    font-size: var(--app-font-sm);
    font-weight: 600;
  }

  &__sub {
    font-size: var(--app-font-xs);
    color: var(--app-text-light);
  }
}
</style>

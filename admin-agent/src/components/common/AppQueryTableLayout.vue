<script setup lang="ts">
defineOptions({ name: "AppQueryTableLayout" });
</script>

<template>
  <div class="app-query-table-layout">
    <div v-if="$slots.header" class="app-query-table-layout__header">
      <slot name="header" />
    </div>

    <section v-if="$slots.query" class="app-query-table-layout__query">
      <slot name="query" />
    </section>

    <section class="app-query-table-layout__table">
      <slot name="table" />
    </section>

    <slot />
  </div>
</template>

<style scoped lang="scss">
.app-query-table-layout {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-3);
  height: 100%;
  min-height: 0;
  overflow: hidden;
  padding: var(--app-space-4);
  background: color-mix(in srgb, var(--app-primary) 3%, var(--app-bg-soft));

  &__header {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--app-space-3);
    min-width: 0;
  }

  &__query {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    width: 100%;
    min-width: 0;

    > * {
      width: 100%;
      min-width: 0;
    }
  }

  &__table {
    display: flex;
    flex: 1;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    padding: var(--app-space-3) var(--app-space-4) var(--app-space-4);
    border: 1px solid var(--app-card-border);
    border-radius: var(--app-radius-card);
    background: var(--app-card-bg);
    box-shadow: var(--app-shadow-card);

    > * {
      display: flex;
      flex: 1;
      flex-direction: column;
      width: 100%;
      min-width: 0;
      min-height: 0;
    }
  }
}
</style>

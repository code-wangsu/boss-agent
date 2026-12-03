<script setup lang="ts">
import { RefreshLeft, Search } from "@element-plus/icons-vue";

defineOptions({ name: "AppQueryPanel" });

interface Props {
  model: Record<string, unknown>;
  labelWidth?: string;
}

const props = withDefaults(defineProps<Props>(), {
  labelWidth: "88px",
});

const emit = defineEmits<{
  search: [];
  reset: [];
}>();
</script>

<template>
  <section class="app-query-panel">
    <el-form
      class="app-query-panel__form"
      :model="props.model"
      :label-width="props.labelWidth"
      label-position="right"
      @submit.prevent="emit('search')"
      @keyup.enter="emit('search')"
    >
      <div class="app-query-panel__row">
        <div class="app-query-panel__fields">
          <slot />
        </div>

        <div class="app-query-panel__actions">
          <el-button type="primary" :icon="Search" @click="emit('search')">
            查询
          </el-button>
          <el-button
            type="primary"
            plain
            :icon="RefreshLeft"
            @click="emit('reset')"
          >
            重置
          </el-button>
          <slot name="actions" />
        </div>
      </div>
    </el-form>
  </section>
</template>

<style scoped lang="scss">
.app-query-panel {
  flex: 0 0 auto;
  padding: var(--app-space-3) var(--app-space-4) var(--app-space-1);
  border: 1px solid var(--app-card-border);
  border-radius: var(--app-radius-card);
  background: var(--app-card-bg);
  box-shadow: var(--app-shadow-card);

  &__row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0 var(--app-space-4);
  }

  &__fields {
    display: flex;
    flex: 1 1 560px;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--app-space-4);
    min-width: 0;

    :deep(.el-form-item) {
      flex: 0 0 260px;
      margin-right: 0;
      margin-bottom: var(--app-space-3);
    }

    :deep(.el-form-item__label) {
      color: var(--app-text-main);
      font-size: var(--app-font-sm);
    }

    :deep(.el-select),
    :deep(.el-input) {
      width: 100%;
    }
  }

  &__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: var(--app-space-2);
    margin-bottom: var(--app-space-3);
    margin-left: auto;
  }
}
</style>

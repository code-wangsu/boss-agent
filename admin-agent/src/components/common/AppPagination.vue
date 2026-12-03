<script setup lang="ts">
defineOptions({ name: "AppPagination", inheritAttrs: false });

const currentPage = defineModel<number>("currentPage", { default: 1 });
const pageSize = defineModel<number>("pageSize", { default: 10 });

interface Props {
  total?: number;
  pageSizes?: number[];
  layout?: string;
  background?: boolean;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  total: 0,
  pageSizes: () => [10, 20, 50, 100],
  layout: "total, sizes, prev, pager, next, jumper",
  background: true,
  disabled: false,
});

const emit = defineEmits<{
  "size-change": [value: number];
  "current-change": [value: number];
}>();

function handleSizeChange(val: number) {
  pageSize.value = val;
  emit("size-change", val);
}

function handleCurrentChange(val: number) {
  currentPage.value = val;
  emit("current-change", val);
}
</script>

<template>
  <el-pagination
    class="app-pagination"
    :background="props.background"
    :current-page="currentPage"
    :page-size="pageSize"
    :page-sizes="props.pageSizes"
    :total="props.total"
    :layout="props.layout"
    :disabled="props.disabled"
    @size-change="handleSizeChange"
    @current-change="handleCurrentChange"
  />
</template>

<style scoped lang="scss">
.app-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--app-space-1);
  --el-pagination-font-size: var(--app-font-sm);

  :deep(.el-pagination__total),
  :deep(.el-pagination__jump) {
    color: var(--app-text-secondary);
    font-variant-numeric: tabular-nums;
  }

  &.is-background :deep(.btn-next),
  &.is-background :deep(.btn-prev),
  &.is-background :deep(.el-pager li) {
    min-width: 28px;
    height: 28px;
    border: 1px solid color-mix(in srgb, var(--app-primary) 12%, var(--app-card-border));
    border-radius: var(--app-radius-button);
    background: var(--app-card-bg);
    color: var(--app-text-secondary);
    font-weight: var(--app-font-weight-medium);
  }

  &.is-background :deep(.btn-next:hover),
  &.is-background :deep(.btn-prev:hover),
  &.is-background :deep(.el-pager li:hover) {
    border-color: color-mix(in srgb, var(--app-primary) 28%, var(--app-card-border));
    background: color-mix(in srgb, var(--app-primary) 8%, var(--app-card-bg));
    color: var(--app-primary-strong);
  }

  &.is-background :deep(.el-pager li.is-active) {
    border-color: var(--app-primary);
    background: var(--app-primary);
    color: #fff;
  }
}
</style>

<script setup lang="ts">
import { computed } from "vue";
import AppEmpty from "./AppEmpty.vue";
import AppPagination from "./AppPagination.vue";

defineOptions({ name: "AppTable", inheritAttrs: false });

export interface TableColumn {
  prop?: string;
  label: string;
  width?: number | string;
  minWidth?: number | string;
  align?: "left" | "center" | "right";
  fixed?: boolean | "left" | "right";
  slot?: string;
  showOverflowTooltip?: boolean;
}

export interface TablePagination {
  pageNum?: number;
  pageSize?: number;
  total?: number;
  pageSizes?: number[];
}

interface Props {
  columns: TableColumn[];
  data: Record<string, unknown>[];
  loading?: boolean;
  rowKey?: string;
  border?: boolean;
  stripe?: boolean;
  showIndex?: boolean;
  showPagination?: boolean;
  pagination?: TablePagination;
  emptyText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  rowKey: "id",
  border: true,
  stripe: true,
  showIndex: false,
  showPagination: false,
  pagination: () => ({ pageNum: 1, pageSize: 10, total: 0 }),
  emptyText: "暂无数据",
});

const emit = defineEmits<{
  "size-change": [value: number];
  "current-change": [value: number];
}>();

const hasPagination = computed(
  () => props.showPagination && (props.pagination?.total ?? 0) > 0,
);
</script>

<template>
  <div class="app-table" :class="{ 'app-table--bordered': props.border }">
    <div v-if="$slots.toolbar" class="app-table__toolbar">
      <slot name="toolbar" />
    </div>

    <div class="app-table__surface">
      <div class="app-table__table-wrap">
        <el-table
          v-loading="props.loading"
          :data="props.data"
          :row-key="props.rowKey"
          :border="props.border"
          :stripe="props.stripe"
          height="100%"
          class="app-table__table"
          :tooltip-options="{ appendTo: 'body' }"
        >
          <el-table-column
            v-if="props.showIndex"
            type="index"
            width="58"
            label="#"
            align="center"
          />

          <el-table-column
            v-for="col in props.columns"
            :key="col.prop || col.label"
            :prop="col.prop"
            :label="col.label"
            :width="col.width"
            :min-width="col.minWidth"
            :align="col.align || 'left'"
            :fixed="col.fixed"
            :show-overflow-tooltip="col.showOverflowTooltip ?? !col.slot"
          >
            <template v-if="col.slot" #default="scope">
              <slot :name="col.slot" :row="scope.row" :index="scope.$index" />
            </template>
          </el-table-column>

          <template #empty>
            <AppEmpty compact :title="props.emptyText" />
          </template>
        </el-table>
      </div>

      <div v-if="hasPagination" class="app-table__pagination">
        <AppPagination
          :current-page="props.pagination.pageNum ?? 1"
          :page-size="props.pagination.pageSize ?? 10"
          :page-sizes="props.pagination.pageSizes"
          :total="props.pagination.total ?? 0"
          @size-change="emit('size-change', $event)"
          @current-change="emit('current-change', $event)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.app-table {
  display: flex;
  flex: 1;
  width: 100%;
  min-height: 0;
  flex-direction: column;
  gap: var(--app-space-3);

  &__toolbar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    gap: var(--app-space-3);
    flex-wrap: wrap;
  }

  &__surface {
    display: flex;
    flex: 1;
    flex-direction: column;
    width: 100%;
    min-height: 0;
    border: 1px solid var(--app-card-border);
    border-radius: var(--app-radius-card);
    background: var(--app-table-surface-bg);
    box-shadow: var(--app-table-surface-shadow);
    overflow: hidden;
  }

  &__table-wrap {
    display: flex;
    flex: 1;
    width: 100%;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: color-mix(in srgb, var(--app-card-bg) 92%, white);
  }

  &__table {
    width: 100%;
    background: transparent;

    :deep(th.el-table__cell) {
      background: var(--app-table-header-bg) !important;
      color: var(--app-table-header-text);
      font-size: var(--app-font-sm);
      font-weight: 600;
    }

    :deep(td.el-table__cell) {
      background: var(--app-card-bg);
    }

    :deep(.el-table__body tr:hover > td.el-table__cell) {
      background: var(--app-table-row-hover) !important;
    }
  }

  &__pagination {
    display: flex;
    flex-shrink: 0;
    justify-content: flex-end;
    padding: var(--app-space-2) var(--app-space-4);
    border-top: 1px solid var(--app-table-pagination-border);
    background: var(--app-table-pagination-bg);
  }
}
</style>

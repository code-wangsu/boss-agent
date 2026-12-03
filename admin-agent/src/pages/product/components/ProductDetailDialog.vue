<script setup lang="ts">
import { computed } from "vue";
import AppDialogForm from "@/components/common/AppDialogForm.vue";
import type { ProductItem } from "@/types/product";
import { formatPremiumRange, resolveCategoryMeta } from "../constants";

defineOptions({ name: "ProductDetailDialog" });

const visible = defineModel<boolean>({ default: false });

interface Props {
  record: ProductItem | null;
}

const props = defineProps<Props>();

const categoryMeta = computed(() =>
  resolveCategoryMeta(props.record?.category || ""),
);
</script>

<template>
  <AppDialogForm
    v-model="visible"
    title="产品详情"
    width="680px"
    :show-footer="false"
  >
    <div v-if="props.record" class="product-detail">
      <div class="product-detail__hero">
        <img
          v-if="props.record.image_url"
          :src="props.record.image_url"
          :alt="props.record.name"
          class="product-detail__cover"
        />
        <div class="product-detail__meta">
          <div class="product-detail__title-row">
            <h3 class="product-detail__name">{{ props.record.name }}</h3>
            <el-tag :type="categoryMeta.tagType" size="small">
              {{ categoryMeta.label }}
            </el-tag>
            <el-tag
              :type="props.record.status === 'active' ? 'success' : 'info'"
              size="small"
            >
              {{ props.record.status === "active" ? "已上架" : "已下架" }}
            </el-tag>
          </div>
          <p class="product-detail__insurer">承保公司：{{ props.record.insurer }}</p>
          <p class="product-detail__premium">
            年缴保费：{{ formatPremiumRange(props.record.min_premium, props.record.max_premium) }}
          </p>
        </div>
      </div>

      <el-descriptions :column="2" border class="product-detail__desc">
        <el-descriptions-item label="产品 ID">
          {{ props.record.id }}
        </el-descriptions-item>
        <el-descriptions-item label="适合人群">
          {{ props.record.target_group || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label="保险条款" :span="2">
          {{ props.record.clause_name }}
        </el-descriptions-item>
        <el-descriptions-item label="产品亮点" :span="2">
          <div
            v-if="props.record.highlights?.length"
            class="product-detail__tags"
          >
            <el-tag
              v-for="(item, idx) in props.record.highlights"
              :key="idx"
              size="small"
              effect="plain"
            >
              {{ item }}
            </el-tag>
          </div>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="产品简介" :span="2">
          {{ props.record.description || "-" }}
        </el-descriptions-item>
      </el-descriptions>
    </div>
  </AppDialogForm>
</template>

<style scoped lang="scss">
.product-detail {
  display: flex;
  flex-direction: column;
  gap: $spacing-4;

  &__hero {
    display: flex;
    gap: $spacing-4;
    padding: $spacing-3;
    border: 1px solid var(--app-card-border);
    border-radius: $radius-md;
    background: var(--app-bg-soft);
  }

  &__cover {
    width: 72px;
    height: 72px;
    border-radius: $radius-md;
    object-fit: cover;
    flex-shrink: 0;
  }

  &__meta {
    flex: 1;
    min-width: 0;
  }

  &__title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: $spacing-2;
  }

  &__name {
    margin: 0;
    color: var(--app-text-main);
    font-size: var(--app-font-md);
  }

  &__insurer,
  &__premium {
    margin: 6px 0 0;
    color: var(--app-text-secondary);
    font-size: var(--app-font-xs);
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
}
</style>

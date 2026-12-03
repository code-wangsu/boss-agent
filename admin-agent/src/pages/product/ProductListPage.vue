<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import AppQueryTableLayout from "@/components/common/AppQueryTableLayout.vue";
import AppQueryPanel from "@/components/common/AppQueryPanel.vue";
import AppTable, { type TableColumn } from "@/components/common/AppTable.vue";
import { deleteProduct, getProductList, patchProduct } from "@/api/product";
import { useDictOptions } from "@/composables/useDictOptions";
import type { ProductItem } from "@/types/product";
import {
  PRODUCT_CATEGORY_OPTIONS,
  PRODUCT_STATUS_OPTIONS,
  formatPremiumRange,
} from "./constants";
import ProductDetailDialog from "./components/ProductDetailDialog.vue";
import ProductFormDrawer from "./components/ProductFormDrawer.vue";

defineOptions({ name: "ProductListPage" });

const { options: categoryOptions, resolveOption: resolveCategoryOption } =
  useDictOptions("product_category", PRODUCT_CATEGORY_OPTIONS);

const loading = shallowRef(false);
const tableData = ref<ProductItem[]>([]);
const total = shallowRef(0);
const pageNum = shallowRef(1);
const pageSize = shallowRef(10);

const query = reactive({
  keyword: "",
  category: "",
  status: "",
});

const formVisible = shallowRef(false);
const detailVisible = shallowRef(false);
const activeRecord = ref<ProductItem | null>(null);

const columns: TableColumn[] = [
  { prop: "name", label: "产品名称", minWidth: 220, slot: "name" },
  { prop: "category", label: "产品分类", width: 120, slot: "category" },
  { prop: "insurer", label: "承保公司", minWidth: 150 },
  { prop: "min_premium", label: "年缴保费区间", minWidth: 170, slot: "premium" },
  { prop: "target_group", label: "适合人群", minWidth: 160 },
  { prop: "highlights", label: "产品亮点", minWidth: 200, slot: "highlights" },
  { prop: "status", label: "上架状态", width: 110, align: "center", slot: "status" },
  { label: "操作", width: 170, fixed: "right", slot: "actions" },
];

async function fetchProducts(targetPage = pageNum.value) {
  pageNum.value = targetPage;
  loading.value = true;
  try {
    const res = await getProductList({
      keyword: query.keyword.trim() || undefined,
      category: query.category || undefined,
      status: query.status || undefined,
      include_inactive: true,
      page: pageNum.value,
      page_size: pageSize.value,
    });
    tableData.value = res.items || [];
    total.value = res.total || 0;
  } catch {
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  void fetchProducts(1);
}

function handleReset() {
  query.keyword = "";
  query.category = "";
  query.status = "";
  void fetchProducts(1);
}

function openCreate() {
  activeRecord.value = null;
  formVisible.value = true;
}

function openEdit(row: ProductItem) {
  activeRecord.value = row;
  formVisible.value = true;
}

function openDetail(row: ProductItem) {
  activeRecord.value = row;
  detailVisible.value = true;
}

async function handleToggleStatus(row: ProductItem) {
  const nextStatus = row.status === "active" ? "inactive" : "active";
  const actionLabel = nextStatus === "active" ? "上架" : "下架";
  try {
    await patchProduct(row.id, { status: nextStatus });
    ElMessage.success(`已${actionLabel}「${row.name}」`);
    await fetchProducts();
  } catch {
    // 失败提示由拦截器统一处理
  }
}

async function handleDelete(row: ProductItem) {
  try {
    await ElMessageBox.confirm(
      `确定删除产品「${row.name}」吗？删除后将无法恢复。`,
      "删除确认",
      {
        type: "warning",
        confirmButtonText: "确定删除",
        cancelButtonText: "取消",
      },
    );
    await deleteProduct(row.id);
    ElMessage.success("产品删除成功");
    const nextPage =
      tableData.value.length === 1 && pageNum.value > 1
        ? pageNum.value - 1
        : pageNum.value;
    await fetchProducts(nextPage);
  } catch {
    // 用户取消或由全局拦截器提示
  }
}

function handleSizeChange(size: number) {
  pageSize.value = size;
  void fetchProducts(1);
}

onMounted(() => {
  void fetchProducts(1);
});
</script>

<template>
  <AppQueryTableLayout>
    <template #query>
      <AppQueryPanel :model="query" @search="handleSearch" @reset="handleReset">
        <el-form-item label="关键词">
          <el-input
            v-model="query.keyword"
            placeholder="产品名称 / 承保公司 / 条款"
            clearable
          />
        </el-form-item>

        <el-form-item label="产品分类">
          <el-select v-model="query.category" placeholder="全部分类" clearable>
            <el-option
              v-for="item in categoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="上架状态">
          <el-select v-model="query.status" placeholder="全部状态" clearable>
            <el-option
              v-for="item in PRODUCT_STATUS_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </AppQueryPanel>
    </template>

    <template #table>
      <AppTable
        :columns="columns"
        :data="tableData as unknown as Record<string, unknown>[]"
        :loading="loading"
        show-index
        show-pagination
        :pagination="{
          pageNum,
          pageSize,
          total,
          pageSizes: [10, 20, 50],
        }"
        empty-text="暂无保险产品数据"
        @current-change="fetchProducts"
        @size-change="handleSizeChange"
      >
        <template #toolbar>
          <div class="product-list__toolbar">
            <el-button
              type="primary"
              plain
              class="app-create-button"
              :icon="Plus"
              @click="openCreate"
            >
              新增产品
            </el-button>
            <span class="product-list__count">共 {{ total }} 款产品</span>
          </div>
        </template>

        <template #name="{ row }">
          <div class="product-list__name-cell">
            <img
              v-if="(row as ProductItem).image_url"
              :src="(row as ProductItem).image_url!"
              :alt="(row as ProductItem).name"
              class="product-list__thumb"
            />
            <div class="product-list__name-meta">
              <div class="product-list__title">{{ (row as ProductItem).name }}</div>
              <div class="product-list__clause">
                {{ (row as ProductItem).clause_name }}
              </div>
            </div>
          </div>
        </template>

        <template #category="{ row }">
          <el-tag
            :type="resolveCategoryOption((row as ProductItem).category).tagType"
            size="small"
          >
            {{ resolveCategoryOption((row as ProductItem).category).label }}
          </el-tag>
        </template>

        <template #premium="{ row }">
          <span class="product-list__premium">
            {{
              formatPremiumRange(
                (row as ProductItem).min_premium,
                (row as ProductItem).max_premium,
              )
            }}
          </span>
        </template>

        <template #highlights="{ row }">
          <div class="product-list__highlights">
            <el-tag
              v-for="(item, idx) in ((row as ProductItem).highlights || []).slice(0, 3)"
              :key="idx"
              size="small"
              effect="plain"
            >
              {{ item }}
            </el-tag>
            <span
              v-if="((row as ProductItem).highlights || []).length > 3"
              class="product-list__more"
            >
              +{{ ((row as ProductItem).highlights || []).length - 3 }}
            </span>
          </div>
        </template>

        <template #status="{ row }">
          <el-tag
            :type="(row as ProductItem).status === 'active' ? 'success' : 'info'"
            size="small"
            class="product-list__status-tag"
            @click="handleToggleStatus(row as ProductItem)"
          >
            {{ (row as ProductItem).status === "active" ? "已上架" : "已下架" }}
          </el-tag>
        </template>

        <template #actions="{ row }">
          <div class="app-table__actions">
            <el-button
              type="success"
              text
              @click="openDetail(row as ProductItem)"
            >
              详情
            </el-button>
            <el-button
              type="primary"
              text
              @click="openEdit(row as ProductItem)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              text
              @click="handleDelete(row as ProductItem)"
            >
              删除
            </el-button>
          </div>
        </template>
      </AppTable>
    </template>

    <ProductFormDrawer
      v-model="formVisible"
      :record="activeRecord"
      @success="fetchProducts()"
    />
    <ProductDetailDialog v-model="detailVisible" :record="activeRecord" />
  </AppQueryTableLayout>
</template>

<style scoped lang="scss">
.product-list {
  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  &__count {
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }

  &__name-cell {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  &__thumb {
    width: 36px;
    height: 36px;
    border-radius: 6px;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid var(--app-card-border);
  }

  &__name-meta {
    min-width: 0;
    flex: 1;
  }

  &__title {
    overflow: hidden;
    color: var(--app-text-main);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__clause {
    overflow: hidden;
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__premium {
    color: var(--app-primary-strong);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  &__highlights {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }

  &__more {
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }

  &__status-tag {
    cursor: pointer;
  }
}
</style>

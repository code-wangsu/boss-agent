<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Delete, Edit, Plus, RefreshLeft, Search } from "@element-plus/icons-vue";
import AppSelectionSidebar from "@/components/common/AppSelectionSidebar.vue";
import AppTable, { type TableColumn } from "@/components/common/AppTable.vue";
import AppDialogForm from "@/components/common/AppDialogForm.vue";
import {
  createDictItem,
  createDictType,
  deleteDictItem,
  deleteDictType,
  getDictItems,
  getDictTypes,
  updateDictItem,
  updateDictType,
} from "@/api/dic";
import type {
  DictItemRecord,
  DictStatus,
  DictTagType,
  DictTypeRecord,
} from "@/types/system";

defineOptions({ name: "DictManagePage" });

const dictTypes = ref<DictTypeRecord[]>([]);
const dictItems = ref<DictItemRecord[]>([]);
const activeDictCode = shallowRef("");
const typesLoading = shallowRef(false);
const itemsLoading = shallowRef(false);
const total = shallowRef(0);
const pageNum = shallowRef(1);
const pageSize = shallowRef(20);

const itemQuery = reactive({
  keyword: "",
  status: "",
});

const itemDialogVisible = shallowRef(false);
const itemSubmitting = shallowRef(false);
const editingItemId = shallowRef<number | null>(null);

const typeDialogVisible = shallowRef(false);
const typeSubmitting = shallowRef(false);
const editingTypeId = shallowRef<number | null>(null);

const tagTypeOptions: Array<{ label: string; value: DictTagType }> = [
  { label: "主题蓝 (primary)", value: "primary" },
  { label: "成功绿 (success)", value: "success" },
  { label: "警示橙 (warning)", value: "warning" },
  { label: "醒目红 (danger)", value: "danger" },
  { label: "中性灰 (info)", value: "info" },
];

const itemForm = reactive({
  label: "",
  value: "",
  tag_type: "primary" as DictTagType,
  sort: 1,
  status: "enabled" as DictStatus,
  remark: "",
});

const typeForm = reactive({
  code: "",
  name: "",
  status: "enabled" as DictStatus,
  remark: "",
});

const columns: TableColumn[] = [
  { prop: "label", label: "字典标签", minWidth: 130, slot: "labelTag" },
  { prop: "value", label: "字典值", minWidth: 140 },
  { prop: "sort", label: "排序", width: 80, align: "center" },
  { prop: "status", label: "状态", width: 96, align: "center", slot: "status" },
  { prop: "remark", label: "备注说明", minWidth: 180 },
  { label: "操作", width: 140, fixed: "right", slot: "actions" },
];

const sidebarItems = computed(() =>
  dictTypes.value.map((item) => ({
    key: item.code,
    label: item.name,
    subLabel: item.code,
  })),
);

const activeDictType = computed(
  () => dictTypes.value.find((item) => item.code === activeDictCode.value) || null,
);

async function fetchTypes(preferredCode?: string) {
  typesLoading.value = true;
  try {
    const list = await getDictTypes();
    dictTypes.value = list;
    const targetCode =
      preferredCode && list.some((t) => t.code === preferredCode)
        ? preferredCode
        : list.some((t) => t.code === activeDictCode.value)
          ? activeDictCode.value
          : list[0]?.code || "";
    activeDictCode.value = targetCode;
  } catch {
    dictTypes.value = [];
    activeDictCode.value = "";
  } finally {
    typesLoading.value = false;
  }
}

async function fetchItems(targetPage = pageNum.value) {
  if (!activeDictCode.value) {
    dictItems.value = [];
    total.value = 0;
    return;
  }
  pageNum.value = targetPage;
  itemsLoading.value = true;
  try {
    const res = await getDictItems({
      dict_code: activeDictCode.value,
      keyword: itemQuery.keyword.trim() || undefined,
      status: itemQuery.status || undefined,
      page: pageNum.value,
      page_size: pageSize.value,
    });
    dictItems.value = res.items || [];
    total.value = res.total || 0;
  } catch {
    dictItems.value = [];
    total.value = 0;
  } finally {
    itemsLoading.value = false;
  }
}

watch(activeDictCode, () => {
  void fetchItems(1);
});

function handleSearch() {
  void fetchItems(1);
}

function handleReset() {
  itemQuery.keyword = "";
  itemQuery.status = "";
  void fetchItems(1);
}

function openCreateType() {
  editingTypeId.value = null;
  typeForm.code = "";
  typeForm.name = "";
  typeForm.status = "enabled";
  typeForm.remark = "";
  typeDialogVisible.value = true;
}

function openEditType() {
  if (!activeDictType.value) {
    return;
  }
  editingTypeId.value = activeDictType.value.id;
  typeForm.code = activeDictType.value.code;
  typeForm.name = activeDictType.value.name;
  typeForm.status = activeDictType.value.status;
  typeForm.remark = activeDictType.value.remark || "";
  typeDialogVisible.value = true;
}

async function handleSaveType() {
  if (!typeForm.name.trim() || (!editingTypeId.value && !typeForm.code.trim())) {
    ElMessage.warning("请填写字典编码和名称");
    return;
  }
  typeSubmitting.value = true;
  try {
    if (editingTypeId.value !== null) {
      const updated = await updateDictType(editingTypeId.value, {
        name: typeForm.name.trim(),
        status: typeForm.status,
        remark: typeForm.remark.trim() || null,
      });
      ElMessage.success("字典分类已更新");
      typeDialogVisible.value = false;
      await fetchTypes(updated.code);
    } else {
      const created = await createDictType({
        code: typeForm.code.trim(),
        name: typeForm.name.trim(),
        status: typeForm.status,
        remark: typeForm.remark.trim() || null,
      });
      ElMessage.success("字典分类已新增");
      typeDialogVisible.value = false;
      await fetchTypes(created.code);
    }
  } finally {
    typeSubmitting.value = false;
  }
}

async function handleDeleteType() {
  if (!activeDictType.value) {
    return;
  }
  try {
    await ElMessageBox.confirm(
      `确定删除字典分类「${activeDictType.value.name}」及其下属字典项吗？`,
      "删除确认",
      {
        type: "warning",
        confirmButtonText: "确定删除",
        cancelButtonText: "取消",
      },
    );
    await deleteDictType(activeDictType.value.id);
    ElMessage.success("字典分类已删除");
    await fetchTypes();
  } catch {
    // 取消或报错由拦截器处理
  }
}

function openCreateItem() {
  editingItemId.value = null;
  itemForm.label = "";
  itemForm.value = "";
  itemForm.tag_type = "primary";
  itemForm.sort = dictItems.value.length + 1;
  itemForm.status = "enabled";
  itemForm.remark = "";
  itemDialogVisible.value = true;
}

function openEditItem(row: DictItemRecord) {
  editingItemId.value = row.id;
  itemForm.label = row.label;
  itemForm.value = row.value;
  itemForm.tag_type = row.tag_type || "primary";
  itemForm.sort = row.sort;
  itemForm.status = row.status;
  itemForm.remark = row.remark || "";
  itemDialogVisible.value = true;
}

async function handleSaveItem() {
  if (!itemForm.label.trim() || !itemForm.value.trim()) {
    ElMessage.warning("请填写字典标签和字典值");
    return;
  }
  itemSubmitting.value = true;
  try {
    if (editingItemId.value !== null) {
      await updateDictItem(editingItemId.value, {
        label: itemForm.label.trim(),
        value: itemForm.value.trim(),
        tag_type: itemForm.tag_type,
        sort: itemForm.sort,
        status: itemForm.status,
        remark: itemForm.remark.trim() || null,
      });
      ElMessage.success("字典项已更新");
    } else {
      await createDictItem({
        dict_code: activeDictCode.value,
        label: itemForm.label.trim(),
        value: itemForm.value.trim(),
        tag_type: itemForm.tag_type,
        sort: itemForm.sort,
        status: itemForm.status,
        remark: itemForm.remark.trim() || null,
      });
      ElMessage.success("字典项已新增");
    }
    itemDialogVisible.value = false;
    await fetchItems();
  } finally {
    itemSubmitting.value = false;
  }
}

async function handleDeleteItem(row: DictItemRecord) {
  try {
    await ElMessageBox.confirm(`确定删除字典项「${row.label}」吗？`, "删除确认", {
      type: "warning",
      confirmButtonText: "确定删除",
      cancelButtonText: "取消",
    });
    await deleteDictItem(row.id);
    ElMessage.success("字典项已删除");
    const nextPage =
      dictItems.value.length === 1 && pageNum.value > 1
        ? pageNum.value - 1
        : pageNum.value;
    await fetchItems(nextPage);
  } catch {
    // 取消或报错由拦截器处理
  }
}

onMounted(() => {
  void fetchTypes();
});
</script>

<template>
  <div class="dict-page">
    <div v-loading="typesLoading" class="dict-page__body">
      <AppSelectionSidebar
        v-model="activeDictCode"
        title="字典分类"
        :items="sidebarItems"
      >
        <template #header-action>
          <div class="dict-page__type-actions">
            <el-button
              type="primary"
              link
              size="small"
              title="新增分类"
              :icon="Plus"
              @click="openCreateType"
            />
            <el-button
              v-if="activeDictType"
              type="primary"
              link
              size="small"
              title="编辑分类"
              :icon="Edit"
              @click="openEditType"
            />
            <el-button
              v-if="activeDictType"
              type="danger"
              link
              size="small"
              title="删除分类"
              :icon="Delete"
              @click="handleDeleteType"
            />
          </div>
        </template>
      </AppSelectionSidebar>

      <section class="dict-page__main">
        <div class="dict-page__filter">
          <el-input
            v-model="itemQuery.keyword"
            placeholder="搜索标签 / 字典值 / 备注"
            clearable
            class="dict-page__filter-input"
            @keyup.enter="handleSearch"
          />
          <el-select
            v-model="itemQuery.status"
            placeholder="全部状态"
            clearable
            class="dict-page__filter-select"
          >
            <el-option label="启用" value="enabled" />
            <el-option label="停用" value="disabled" />
          </el-select>
          <el-button type="primary" :icon="Search" @click="handleSearch">
            查询
          </el-button>
          <el-button
            type="primary"
            plain
            :icon="RefreshLeft"
            @click="handleReset"
          >
            重置
          </el-button>
        </div>

        <AppTable
          :columns="columns"
          :data="dictItems as unknown as Record<string, unknown>[]"
          :loading="itemsLoading"
          show-index
          show-pagination
          :pagination="{
            pageNum,
            pageSize,
            total,
            pageSizes: [10, 20, 50],
          }"
          empty-text="当前字典分类暂无字典项"
          @current-change="fetchItems"
          @size-change="(size) => { pageSize = size; void fetchItems(1); }"
        >
          <template #toolbar>
            <div class="dict-page__toolbar">
              <el-button
                type="primary"
                plain
                class="app-create-button"
                :icon="Plus"
                :disabled="!activeDictCode"
                @click="openCreateItem"
              >
                新增字典项
              </el-button>
              <span class="dict-page__tip">
                当前字典编码：{{ activeDictCode || "-" }}
              </span>
            </div>
          </template>

          <template #labelTag="{ row }">
            <el-tag
              v-if="(row as DictItemRecord).id"
              :type="(row as DictItemRecord).tag_type || 'primary'"
              size="small"
              effect="light"
            >
              {{ (row as DictItemRecord).label }}
            </el-tag>
          </template>

          <template #status="{ row }">
            <el-tag
              v-if="(row as DictItemRecord).id"
              :type="(row as DictItemRecord).status === 'enabled' ? 'success' : 'info'"
              size="small"
            >
              {{ (row as DictItemRecord).status === "enabled" ? "启用" : "停用" }}
            </el-tag>
          </template>

          <template #actions="{ row }">
            <div v-if="(row as DictItemRecord).id" class="app-table__actions">
              <el-button
                type="primary"
                text
                @click="openEditItem(row as DictItemRecord)"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                text
                @click="handleDeleteItem(row as DictItemRecord)"
              >
                删除
              </el-button>
            </div>
          </template>
        </AppTable>
      </section>
    </div>

    <AppDialogForm
      v-model="itemDialogVisible"
      :title="editingItemId !== null ? '编辑字典项' : '新增字典项'"
      width="520px"
      :submit-loading="itemSubmitting"
      @confirm="handleSaveItem"
    >
      <el-form :model="itemForm" label-width="88px">
        <el-form-item label="字典编码">
          <el-input :model-value="activeDictCode" disabled />
        </el-form-item>
        <el-form-item label="字典标签" required>
          <el-input v-model="itemForm.label" placeholder="例如：医疗险" />
        </el-form-item>
        <el-form-item label="字典值" required>
          <el-input v-model="itemForm.value" placeholder="例如：medical" />
        </el-form-item>
        <el-form-item label="标签配色">
          <el-select v-model="itemForm.tag_type" style="width: 100%">
            <el-option
              v-for="opt in tagTypeOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="itemForm.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="itemForm.status">
            <el-radio value="enabled">启用</el-radio>
            <el-radio value="disabled">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="itemForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
    </AppDialogForm>

    <AppDialogForm
      v-model="typeDialogVisible"
      :title="editingTypeId !== null ? '编辑字典分类' : '新增字典分类'"
      width="500px"
      :submit-loading="typeSubmitting"
      @confirm="handleSaveType"
    >
      <el-form :model="typeForm" label-width="88px">
        <el-form-item label="分类编码" required>
          <el-input
            v-model="typeForm.code"
            :disabled="editingTypeId !== null"
            placeholder="例如：claim_status"
          />
        </el-form-item>
        <el-form-item label="分类名称" required>
          <el-input v-model="typeForm.name" placeholder="例如：理赔状态" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="typeForm.status">
            <el-radio value="enabled">启用</el-radio>
            <el-radio value="disabled">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="typeForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
    </AppDialogForm>
  </div>
</template>

<style scoped lang="scss">
.dict-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: var(--app-space-4);
  background: color-mix(in srgb, var(--app-primary) 3%, var(--app-bg-soft));

  &__body {
    display: flex;
    flex: 1;
    min-height: 0;
    gap: var(--app-space-3);
  }

  &__type-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__main {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--app-space-3);
    min-width: 0;
    min-height: 0;
    padding: var(--app-space-3) var(--app-space-4) var(--app-space-4);
    border: 1px solid var(--app-card-border);
    border-radius: var(--app-radius-card);
    background: var(--app-card-bg);
    box-shadow: var(--app-shadow-card);
  }

  &__filter {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-space-2);
  }

  &__filter-input {
    width: 220px;
  }

  &__filter-select {
    width: 140px;
  }

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  &__tip {
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }
}
</style>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, shallowRef } from "vue";
import { ElMessage, ElMessageBox, type TreeInstance } from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import AppQueryTableLayout from "@/components/common/AppQueryTableLayout.vue";
import AppQueryPanel from "@/components/common/AppQueryPanel.vue";
import AppTable, { type TableColumn } from "@/components/common/AppTable.vue";
import AppDialogForm from "@/components/common/AppDialogForm.vue";
import { ADMIN_MENUS } from "@/router/menus";
import type { RoleRecord } from "@/types/system";

defineOptions({ name: "RoleManagePage" });

const query = reactive({
  keyword: "",
  status: "",
});

const appliedQuery = reactive({
  keyword: "",
  status: "",
});

const dialogVisible = shallowRef(false);
const permVisible = shallowRef(false);
const editingId = shallowRef<number | null>(null);
const permRoleId = shallowRef<number | null>(null);
const treeRef = shallowRef<TreeInstance>();

const roles = ref<RoleRecord[]>([
  {
    id: 1,
    roleName: "超级管理员",
    roleCode: "SUPER_ADMIN",
    description: "拥有系统管理与产品管理全部菜单权限",
    status: "enabled",
    menuKeys: [
      "system-files",
      "system-users",
      "system-dicts",
      "system-roles",
      "product-list",
    ],
    updatedAt: "2026-12-01 10:00:00",
  },
  {
    id: 2,
    roleName: "产品运营",
    roleCode: "PRODUCT_MANAGER",
    description: "负责保险产品上下架、文件及字典维护",
    status: "enabled",
    menuKeys: ["system-files", "system-dicts", "product-list"],
    updatedAt: "2026-12-02 11:30:00",
  },
  {
    id: 3,
    roleName: "只读审计员",
    roleCode: "AUDITOR",
    description: "仅查看产品目录与文件台账",
    status: "enabled",
    menuKeys: ["system-files", "product-list"],
    updatedAt: "2026-12-02 15:45:00",
  },
]);

const form = reactive({
  roleName: "",
  roleCode: "",
  description: "",
  status: "enabled" as "enabled" | "disabled",
});

const columns: TableColumn[] = [
  { prop: "roleName", label: "角色名称", minWidth: 150 },
  { prop: "roleCode", label: "角色编码", minWidth: 160 },
  { prop: "description", label: "角色描述", minWidth: 220 },
  { prop: "menuKeys", label: "授权菜单数", width: 120, align: "center", slot: "menuCount" },
  { prop: "status", label: "状态", width: 96, align: "center", slot: "status" },
  { prop: "updatedAt", label: "更新时间", width: 170 },
  { label: "操作", width: 200, fixed: "right", slot: "actions" },
];

const filteredRoles = computed(() =>
  roles.value.filter((item) => {
    const kw = appliedQuery.keyword.toLowerCase();
    if (
      kw &&
      !item.roleName.toLowerCase().includes(kw) &&
      !item.roleCode.toLowerCase().includes(kw)
    ) {
      return false;
    }
    if (appliedQuery.status && item.status !== appliedQuery.status) {
      return false;
    }
    return true;
  }),
);

function handleSearch() {
  appliedQuery.keyword = query.keyword.trim();
  appliedQuery.status = query.status;
}

function handleReset() {
  query.keyword = "";
  query.status = "";
  handleSearch();
}

function openCreate() {
  editingId.value = null;
  form.roleName = "";
  form.roleCode = "";
  form.description = "";
  form.status = "enabled";
  dialogVisible.value = true;
}

function openEdit(row: RoleRecord) {
  editingId.value = row.id;
  form.roleName = row.roleName;
  form.roleCode = row.roleCode;
  form.description = row.description;
  form.status = row.status;
  dialogVisible.value = true;
}

function handleSave() {
  if (!form.roleName.trim() || !form.roleCode.trim()) {
    ElMessage.warning("请填写角色名称和编码");
    return;
  }
  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  if (editingId.value !== null) {
    roles.value = roles.value.map((item) =>
      item.id === editingId.value
        ? {
            ...item,
            roleName: form.roleName.trim(),
            roleCode: form.roleCode.trim(),
            description: form.description.trim(),
            status: form.status,
            updatedAt: now,
          }
        : item,
    );
    ElMessage.success("角色信息已更新");
  } else {
    const nextId =
      roles.value.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    roles.value.unshift({
      id: nextId,
      roleName: form.roleName.trim(),
      roleCode: form.roleCode.trim(),
      description: form.description.trim(),
      status: form.status,
      menuKeys: ["product-list"],
      updatedAt: now,
    });
    ElMessage.success("角色已新增");
  }
  dialogVisible.value = false;
}

async function openPermConfig(row: RoleRecord) {
  permRoleId.value = row.id;
  permVisible.value = true;
  await nextTick();
  treeRef.value?.setCheckedKeys(row.menuKeys);
}

function handleSavePerms() {
  if (permRoleId.value === null) {
    return;
  }
  const checked = (treeRef.value?.getCheckedKeys(true) || []) as string[];
  roles.value = roles.value.map((item) =>
    item.id === permRoleId.value ? { ...item, menuKeys: checked } : item,
  );
  permVisible.value = false;
  ElMessage.success("菜单权限已更新");
}

async function handleDelete(row: RoleRecord) {
  try {
    await ElMessageBox.confirm(`确定删除角色「${row.roleName}」吗？`, "删除确认", {
      type: "warning",
      confirmButtonText: "确定",
      cancelButtonText: "取消",
    });
    roles.value = roles.value.filter((item) => item.id !== row.id);
    ElMessage.success("角色已移除");
  } catch {
    // 取消删除
  }
}
</script>

<template>
  <AppQueryTableLayout>
    <template #query>
      <AppQueryPanel :model="query" @search="handleSearch" @reset="handleReset">
        <el-form-item label="角色搜索">
          <el-input
            v-model="query.keyword"
            placeholder="角色名称 / 角色编码"
            clearable
          />
        </el-form-item>
        <el-form-item label="角色状态">
          <el-select v-model="query.status" placeholder="全部状态" clearable>
            <el-option label="启用" value="enabled" />
            <el-option label="停用" value="disabled" />
          </el-select>
        </el-form-item>
      </AppQueryPanel>
    </template>

    <template #table>
      <AppTable
        :columns="columns"
        :data="filteredRoles as unknown as Record<string, unknown>[]"
        show-index
      >
        <template #toolbar>
          <div class="system-toolbar">
            <el-button
              type="primary"
              plain
              class="app-create-button"
              :icon="Plus"
              @click="openCreate"
            >
              新增角色
            </el-button>
            <span class="system-toolbar__tip">前端交互骨架（后续可对接 RBAC 权限接口）</span>
          </div>
        </template>

        <template #menuCount="{ row }">
          <el-tag size="small" effect="plain">
            {{ (row as RoleRecord).menuKeys.length }} 项
          </el-tag>
        </template>

        <template #status="{ row }">
          <el-tag
            :type="(row as RoleRecord).status === 'enabled' ? 'success' : 'info'"
            size="small"
          >
            {{ (row as RoleRecord).status === "enabled" ? "启用" : "停用" }}
          </el-tag>
        </template>

        <template #actions="{ row }">
          <div class="app-table__actions">
            <el-button
              type="success"
              text
              @click="openPermConfig(row as RoleRecord)"
            >
              菜单权限
            </el-button>
            <el-button type="primary" text @click="openEdit(row as RoleRecord)">
              编辑
            </el-button>
            <el-button
              type="danger"
              text
              @click="handleDelete(row as RoleRecord)"
            >
              删除
            </el-button>
          </div>
        </template>
      </AppTable>
    </template>

    <AppDialogForm
      v-model="dialogVisible"
      :title="editingId !== null ? '编辑角色' : '新增角色'"
      width="520px"
      @confirm="handleSave"
    >
      <el-form :model="form" label-width="88px">
        <el-form-item label="角色名称" required>
          <el-input v-model="form.roleName" placeholder="例如：产品运营" />
        </el-form-item>
        <el-form-item label="角色编码" required>
          <el-input v-model="form.roleCode" placeholder="例如：PRODUCT_MANAGER" />
        </el-form-item>
        <el-form-item label="角色状态">
          <el-radio-group v-model="form.status">
            <el-radio value="enabled">启用</el-radio>
            <el-radio value="disabled">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="描述说明">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
    </AppDialogForm>

    <AppDialogForm
      v-model="permVisible"
      title="配置菜单权限"
      width="460px"
      @confirm="handleSavePerms"
    >
      <el-tree
        ref="treeRef"
        :data="ADMIN_MENUS"
        node-key="key"
        show-checkbox
        default-expand-all
        :props="{ label: 'label', children: 'children' }"
      />
    </AppDialogForm>
  </AppQueryTableLayout>
</template>

<style scoped lang="scss">
.system-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;

  &__tip {
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }
}
</style>

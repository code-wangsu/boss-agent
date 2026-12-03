<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from "vue";
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import AppQueryTableLayout from "@/components/common/AppQueryTableLayout.vue";
import AppQueryPanel from "@/components/common/AppQueryPanel.vue";
import AppTable, { type TableColumn } from "@/components/common/AppTable.vue";
import AppDialogForm from "@/components/common/AppDialogForm.vue";
import {
  createUser,
  deleteUser,
  getUserList,
  patchUser,
  updateUser,
} from "@/api/user";
import { useDictOptions } from "@/composables/useDictOptions";
import type { UserRecord, UserStatus } from "@/types/system";

defineOptions({ name: "UserManagePage" });

const { options: statusOptions, resolveOption: resolveStatusOption } =
  useDictOptions("user_status", [
    { label: "正常", value: "active", tagType: "success" },
    { label: "已停用", value: "disabled", tagType: "info" },
  ]);

const loading = shallowRef(false);
const users = ref<UserRecord[]>([]);
const total = shallowRef(0);
const pageNum = shallowRef(1);
const pageSize = shallowRef(10);

const query = reactive({
  keyword: "",
  status: "",
});

const dialogVisible = shallowRef(false);
const submitting = shallowRef(false);
const editingId = shallowRef<number | null>(null);
const formRef = shallowRef<FormInstance>();

const form = reactive({
  username: "",
  display_name: "",
  email: "",
  password: "",
  status: "active" as UserStatus,
});

const isEditMode = computed(() => editingId.value !== null);

const rules: FormRules = {
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  email: [
    { required: true, message: "请输入电子邮箱", trigger: "blur" },
    { type: "email", message: "邮箱格式不正确", trigger: "blur" },
  ],
  password: [
    {
      validator: (_rule, value: string, callback) => {
        if (!isEditMode.value && (!value || value.length < 6)) {
          callback(new Error("新增用户密码至少 6 位"));
          return;
        }
        if (isEditMode.value && value && value.length < 6) {
          callback(new Error("重置密码至少 6 位"));
          return;
        }
        callback();
      },
      trigger: "blur",
    },
  ],
};

const columns: TableColumn[] = [
  { prop: "username", label: "用户名", minWidth: 140 },
  { prop: "display_name", label: "姓名 / 昵称", minWidth: 140, slot: "displayName" },
  { prop: "email", label: "邮箱", minWidth: 200 },
  { prop: "status", label: "账号状态", width: 100, align: "center", slot: "status" },
  { prop: "created_at", label: "创建时间", width: 170, slot: "createdAt" },
  { label: "操作", width: 180, fixed: "right", slot: "actions" },
];

async function fetchUsers(targetPage = pageNum.value) {
  pageNum.value = targetPage;
  loading.value = true;
  try {
    const res = await getUserList({
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
      page: pageNum.value,
      page_size: pageSize.value,
    });
    users.value = res.items || [];
    total.value = res.total || 0;
  } catch {
    users.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  void fetchUsers(1);
}

function handleReset() {
  query.keyword = "";
  query.status = "";
  void fetchUsers(1);
}

function handleSizeChange(size: number) {
  pageSize.value = size;
  void fetchUsers(1);
}

function openCreate() {
  editingId.value = null;
  form.username = "";
  form.display_name = "";
  form.email = "";
  form.password = "";
  form.status = "active";
  dialogVisible.value = true;
  formRef.value?.clearValidate();
}

function openEdit(row: UserRecord) {
  editingId.value = row.id;
  form.username = row.username;
  form.display_name = row.display_name || "";
  form.email = row.email;
  form.password = "";
  form.status = row.status;
  dialogVisible.value = true;
  formRef.value?.clearValidate();
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid || submitting.value) {
    return;
  }

  submitting.value = true;
  try {
    if (editingId.value !== null) {
      await updateUser(editingId.value, {
        username: form.username.trim(),
        email: form.email.trim(),
        display_name: form.display_name.trim() || null,
        status: form.status,
        ...(form.password ? { password: form.password } : {}),
      });
      ElMessage.success("用户信息已更新");
    } else {
      await createUser({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        display_name: form.display_name.trim() || null,
        status: form.status,
      });
      ElMessage.success("用户新增成功");
    }
    dialogVisible.value = false;
    await fetchUsers();
  } finally {
    submitting.value = false;
  }
}

async function handleToggleStatus(row: UserRecord) {
  const nextStatus: UserStatus = row.status === "active" ? "disabled" : "active";
  await patchUser(row.id, { status: nextStatus });
  ElMessage.success(
    nextStatus === "active" ? `已启用「${row.username}」` : `已停用「${row.username}」`,
  );
  await fetchUsers();
}

async function handleDelete(row: UserRecord) {
  try {
    await ElMessageBox.confirm(`确定删除用户「${row.username}」吗？`, "删除确认", {
      type: "warning",
      confirmButtonText: "确定删除",
      cancelButtonText: "取消",
    });
    await deleteUser(row.id);
    ElMessage.success("用户已删除");
    const nextPage =
      users.value.length === 1 && pageNum.value > 1
        ? pageNum.value - 1
        : pageNum.value;
    await fetchUsers(nextPage);
  } catch {
    // 取消或报错由拦截器处理
  }
}

onMounted(() => {
  void fetchUsers(1);
});
</script>

<template>
  <AppQueryTableLayout>
    <template #query>
      <AppQueryPanel :model="query" @search="handleSearch" @reset="handleReset">
        <el-form-item label="用户搜索">
          <el-input
            v-model="query.keyword"
            placeholder="用户名 / 姓名 / 邮箱"
            clearable
          />
        </el-form-item>
        <el-form-item label="账号状态">
          <el-select v-model="query.status" placeholder="全部状态" clearable>
            <el-option
              v-for="item in statusOptions"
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
        :data="users as unknown as Record<string, unknown>[]"
        :loading="loading"
        show-index
        show-pagination
        :pagination="{
          pageNum,
          pageSize,
          total,
          pageSizes: [10, 20, 50],
        }"
        empty-text="暂无用户数据"
        @current-change="fetchUsers"
        @size-change="handleSizeChange"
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
              新增用户
            </el-button>
            <span class="system-toolbar__tip">共 {{ total }} 位用户</span>
          </div>
        </template>

        <template #displayName="{ row }">
          <span>{{ (row as UserRecord).display_name || "-" }}</span>
        </template>

        <template #status="{ row }">
          <el-tag
            v-if="(row as UserRecord).id"
            :type="resolveStatusOption((row as UserRecord).status).tagType"
            size="small"
          >
            {{ resolveStatusOption((row as UserRecord).status).label }}
          </el-tag>
        </template>

        <template #createdAt="{ row }">
          <span>
            {{
              ((row as UserRecord).created_at || "")
                .slice(0, 19)
                .replace("T", " ") || "-"
            }}
          </span>
        </template>

        <template #actions="{ row }">
          <div v-if="(row as UserRecord).id" class="app-table__actions">
            <el-button type="primary" text @click="openEdit(row as UserRecord)">
              编辑
            </el-button>
            <el-button
              type="success"
              text
              @click="handleToggleStatus(row as UserRecord)"
            >
              {{ (row as UserRecord).status === "active" ? "停用" : "启用" }}
            </el-button>
            <el-button
              type="danger"
              text
              @click="handleDelete(row as UserRecord)"
            >
              删除
            </el-button>
          </div>
        </template>
      </AppTable>
    </template>

    <AppDialogForm
      v-model="dialogVisible"
      :title="isEditMode ? '编辑用户' : '新增用户'"
      width="540px"
      :submit-loading="submitting"
      @confirm="handleSave"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入登录用户名" />
        </el-form-item>
        <el-form-item label="显示名称" prop="display_name">
          <el-input v-model="form.display_name" placeholder="请输入姓名或昵称" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入电子邮箱" />
        </el-form-item>
        <el-form-item :label="isEditMode ? '重置密码' : '登录密码'" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="isEditMode ? '留空则保持原密码不变（不少于6位）' : '请输入登录密码（不少于6位）'"
          />
        </el-form-item>
        <el-form-item label="账号状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio
              v-for="item in statusOptions"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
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

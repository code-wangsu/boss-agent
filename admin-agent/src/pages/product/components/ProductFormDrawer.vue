<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from "vue";
import {
  ElMessage,
  type FormInstance,
  type FormRules,
  type UploadRequestOptions,
} from "element-plus";
import { Document, Picture, UploadFilled } from "@element-plus/icons-vue";
import AppDrawerForm from "@/components/common/AppDrawerForm.vue";
import { uploadFileToCos } from "@/api/file";
import { createProduct, updateProduct } from "@/api/product";
import { useDictOptions } from "@/composables/useDictOptions";
import type { ProductItem, ProductPayload, ProductStatus } from "@/types/product";
import { PRODUCT_CATEGORY_OPTIONS, PRODUCT_STATUS_OPTIONS } from "../constants";

defineOptions({ name: "ProductFormDrawer" });

const { options: categoryOptions } = useDictOptions(
  "product_category",
  PRODUCT_CATEGORY_OPTIONS,
);

const visible = defineModel<boolean>({ default: false });

interface Props {
  record?: ProductItem | null;
}

const props = withDefaults(defineProps<Props>(), {
  record: null,
});

const emit = defineEmits<{
  success: [];
}>();

const formRef = shallowRef<FormInstance>();
const submitting = shallowRef(false);
const imageUploading = shallowRef(false);
const clauseUploading = shallowRef(false);
const uploadedClauseUrl = shallowRef("");

interface FormState {
  name: string;
  clause_name: string;
  category: string;
  insurer: string;
  image_url: string;
  description: string;
  min_premium: number | undefined;
  max_premium: number | undefined;
  target_group: string;
  highlightsText: string;
  status: ProductStatus;
}

const form = reactive<FormState>({
  name: "",
  clause_name: "",
  category: "medical",
  insurer: "",
  image_url: "",
  description: "",
  min_premium: undefined,
  max_premium: undefined,
  target_group: "",
  highlightsText: "",
  status: "active",
});

const isEditMode = computed(() => Boolean(props.record?.id));
const drawerTitle = computed(() =>
  isEditMode.value ? "编辑保险产品" : "新增保险产品",
);

const rules: FormRules<FormState> = {
  name: [{ required: true, message: "请输入产品名称", trigger: "blur" }],
  clause_name: [{ required: true, message: "请输入条款名称", trigger: "blur" }],
  category: [{ required: true, message: "请选择产品分类", trigger: "change" }],
  insurer: [{ required: true, message: "请输入承保公司", trigger: "blur" }],
  max_premium: [
    {
      validator: (_rule, value, callback) => {
        if (
          value !== undefined &&
          form.min_premium !== undefined &&
          Number(value) < Number(form.min_premium)
        ) {
          callback(new Error("最高保费不能小于最低保费"));
          return;
        }
        callback();
      },
      trigger: "change",
    },
  ],
};

function resetForm() {
  const row = props.record;
  uploadedClauseUrl.value = "";
  if (row) {
    form.name = row.name;
    form.clause_name = row.clause_name;
    form.category = row.category;
    form.insurer = row.insurer;
    form.image_url = row.image_url || "";
    form.description = row.description || "";
    form.min_premium =
      row.min_premium !== null && row.min_premium !== ""
        ? Number(row.min_premium)
        : undefined;
    form.max_premium =
      row.max_premium !== null && row.max_premium !== ""
        ? Number(row.max_premium)
        : undefined;
    form.target_group = row.target_group || "";
    form.highlightsText = Array.isArray(row.highlights)
      ? row.highlights.join("\n")
      : "";
    form.status = row.status || "active";
  } else {
    form.name = "";
    form.clause_name = "";
    form.category = "medical";
    form.insurer = "";
    form.image_url = "";
    form.description = "";
    form.min_premium = undefined;
    form.max_premium = undefined;
    form.target_group = "";
    form.highlightsText = "";
    form.status = "active";
  }
}

watch(
  visible,
  (open) => {
    if (open) {
      resetForm();
      formRef.value?.clearValidate();
    }
  },
  { immediate: true },
);

async function handleImageUpload(options: UploadRequestOptions) {
  imageUploading.value = true;
  try {
    const result = await uploadFileToCos(options.file, "images");
    form.image_url = result.url;
    ElMessage.success("封面图片已上传至 COS");
  } catch {
    // 错误已由全局拦截器统一提示
  } finally {
    imageUploading.value = false;
  }
}

async function handleClauseUpload(options: UploadRequestOptions) {
  clauseUploading.value = true;
  try {
    const result = await uploadFileToCos(options.file, "clauses");
    form.clause_name = result.filename || options.file.name;
    uploadedClauseUrl.value = result.url;
    ElMessage.success("条款文件已上传至 COS");
  } catch {
    // 错误已由全局拦截器统一提示
  } finally {
    clauseUploading.value = false;
  }
}

function buildPayload(): ProductPayload {
  const highlights = form.highlightsText
    .split(/[\n,，]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    name: form.name.trim(),
    clause_name: form.clause_name.trim(),
    category: form.category.trim(),
    insurer: form.insurer.trim(),
    image_url: form.image_url.trim() || null,
    description: form.description.trim() || null,
    min_premium: form.min_premium ?? null,
    max_premium: form.max_premium ?? null,
    target_group: form.target_group.trim() || null,
    highlights: highlights.length ? highlights : [],
    status: form.status,
  };
}

async function handleConfirm() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid || submitting.value) {
    return;
  }

  submitting.value = true;
  try {
    const payload = buildPayload();
    if (isEditMode.value && props.record) {
      await updateProduct(props.record.id, payload);
      ElMessage.success("产品修改成功");
    } else {
      await createProduct(payload);
      ElMessage.success("产品新增成功");
    }
    visible.value = false;
    emit("success");
  } catch {
    // 错误由全局拦截器统一提示
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDrawerForm
    v-model="visible"
    :title="drawerTitle"
    size="660px"
    direction="rtl"
    :submit-loading="submitting"
    @confirm="handleConfirm"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="96px"
      class="product-drawer-form"
    >
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="产品名称" prop="name">
            <el-input v-model="form.name" placeholder="请输入保险产品名称" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="产品分类" prop="category">
            <el-select v-model="form.category" placeholder="请选择产品分类">
              <el-option
                v-for="item in categoryOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="承保公司" prop="insurer">
            <el-input v-model="form.insurer" placeholder="请输入承保公司名称" clearable />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="上架状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio
                v-for="item in PRODUCT_STATUS_OPTIONS"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="条款名称" prop="clause_name">
        <div class="product-drawer-form__upload-row">
          <el-input
            v-model="form.clause_name"
            placeholder="例如：复星联合优选二号长期住院医疗险条款.pdf"
            clearable
          />
          <el-upload
            :show-file-list="false"
            accept=".pdf,.doc,.docx"
            :http-request="handleClauseUpload"
          >
            <el-button
              type="primary"
              plain
              :loading="clauseUploading"
              :icon="Document"
            >
              上传条款到 COS
            </el-button>
          </el-upload>
        </div>
        <div v-if="uploadedClauseUrl" class="product-drawer-form__cos-tip">
          已上传 COS：<a :href="uploadedClauseUrl" target="_blank" rel="noreferrer">{{
            uploadedClauseUrl
          }}</a>
        </div>
      </el-form-item>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="最低保费" prop="min_premium">
            <el-input-number
              v-model="form.min_premium"
              :min="0"
              :precision="2"
              :step="50"
              controls-position="right"
              placeholder="年缴最低保费（元）"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="最高保费" prop="max_premium">
            <el-input-number
              v-model="form.max_premium"
              :min="0"
              :precision="2"
              :step="100"
              controls-position="right"
              placeholder="年缴最高保费（元，可选）"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="适合人群" prop="target_group">
        <el-input
          v-model="form.target_group"
          placeholder="例如：30天-60周岁（1-4类职业）"
          clearable
        />
      </el-form-item>

      <el-form-item label="封面图片" prop="image_url">
        <div class="product-drawer-form__image-panel">
          <div class="product-drawer-form__upload-row">
            <el-input
              v-model="form.image_url"
              placeholder="上传图片至 COS 自动生成，或直接填写图片 URL"
              clearable
            />
            <el-upload
              :show-file-list="false"
              accept="image/*"
              :http-request="handleImageUpload"
            >
              <el-button
                type="primary"
                plain
                :loading="imageUploading"
                :icon="UploadFilled"
              >
                上传图片到 COS
              </el-button>
            </el-upload>
          </div>

          <div v-if="form.image_url" class="product-drawer-form__preview">
            <img :src="form.image_url" alt="产品封面预览" />
          </div>
          <div v-else class="product-drawer-form__preview-empty">
            <el-icon><Picture /></el-icon>
            <span>暂无封面预览，支持上传 png / jpg / webp 到腾讯云 COS</span>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="产品亮点" prop="highlightsText">
        <el-input
          v-model="form.highlightsText"
          type="textarea"
          :rows="3"
          placeholder="每行或使用英文逗号分隔一条亮点，例如：保证续保20年"
        />
      </el-form-item>

      <el-form-item label="产品简介" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="4"
          placeholder="请输入保险责任概述与核心说明"
        />
      </el-form-item>
    </el-form>
  </AppDrawerForm>
</template>

<style scoped lang="scss">
.product-drawer-form {
  padding-top: $spacing-1;

  :deep(.el-select) {
    width: 100%;
  }

  &__upload-row {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    width: 100%;

    > :first-child {
      flex: 1;
      min-width: 0;
    }
  }

  &__cos-tip {
    margin-top: 6px;
    color: var(--app-success);
    font-size: var(--app-font-xs);
    word-break: break-all;

    a {
      color: var(--app-primary-strong);
      text-decoration: underline;
    }
  }

  &__image-panel {
    display: flex;
    flex-direction: column;
    gap: $spacing-2;
    width: 100%;
  }

  &__preview {
    width: 104px;
    height: 104px;
    padding: 4px;
    border: 1px solid var(--app-card-border);
    border-radius: $radius-md;
    background: var(--app-bg-soft);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: $radius-sm;
    }
  }

  &__preview-empty {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border: 1px dashed var(--app-card-border);
    border-radius: $radius-md;
    background: var(--app-bg-soft);
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }
}
</style>

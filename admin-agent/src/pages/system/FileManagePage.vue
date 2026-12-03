<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from "vue";
import { ElMessage, type UploadFile } from "element-plus";
import { Upload } from "@element-plus/icons-vue";
import AppQueryTableLayout from "@/components/common/AppQueryTableLayout.vue";
import AppQueryPanel from "@/components/common/AppQueryPanel.vue";
import AppTable, { type TableColumn } from "@/components/common/AppTable.vue";
import AppDialogForm from "@/components/common/AppDialogForm.vue";
import { MAX_FILE_SIZE_BYTES } from "@/api/file";
import { useFileManager } from "@/composables/useFileManager";
import type { FileRecord } from "@/types/system";
import { formatFileSize } from "@/utils/chunkUpload";

defineOptions({ name: "FileManagePage" });

const {
  loading,
  records,
  total,
  pageNum,
  pageSize,
  query,
  fetchFiles,
  startUpload,
  pauseUpload,
  resumeUpload,
  isPaused,
  hasLocalFile,
  updateFile,
  removeFile,
  downloadFile,
} = useFileManager();

const uploadVisible = shallowRef(false);
const editVisible = shallowRef(false);
const editSubmitting = shallowRef(false);
const selectedFile = ref<File | null>(null);
const resumeTargetRow = ref<FileRecord | null>(null);
const resumeInputRef = shallowRef<HTMLInputElement | null>(null);

const uploadForm = reactive({
  module: "产品条款",
  remark: "",
});

const editForm = reactive({
  id: 0,
  file_name: "",
  module: "产品条款",
  remark: "",
});

const columns: TableColumn[] = [
  { prop: "file_name", label: "文件名称", minWidth: 230, slot: "fileName" },
  { prop: "file_type", label: "类型", width: 88, align: "center", slot: "fileType" },
  { prop: "module", label: "所属模块", width: 112 },
  { prop: "file_size", label: "大小", width: 100, slot: "fileSize" },
  { prop: "upload_progress", label: "上传进度", minWidth: 210, slot: "progress" },
  { prop: "uploader", label: "上传人", width: 110 },
  { prop: "updated_at", label: "更新时间", width: 168, slot: "updatedAt" },
  { label: "操作", width: 230, fixed: "right", slot: "actions" },
];

function handleSearch() {
  void fetchFiles(1);
}

function handleReset() {
  query.keyword = "";
  query.file_type = "";
  query.module = "";
  query.upload_status = "";
  void fetchFiles(1);
}

function handleSizeChange(size: number) {
  pageSize.value = size;
  void fetchFiles(1);
}

function openUploadDialog() {
  selectedFile.value = null;
  uploadForm.module = "产品条款";
  uploadForm.remark = "";
  uploadVisible.value = true;
}

function handleFileSelect(uploadFile: UploadFile) {
  const raw = uploadFile.raw;
  if (!raw) {
    return;
  }
  if (raw.size > MAX_FILE_SIZE_BYTES) {
    ElMessage.warning("文件最大不能超过 20MB");
    return;
  }
  selectedFile.value = raw;
}

async function handleConfirmUpload() {
  if (!selectedFile.value) {
    ElMessage.warning("请先选择要上传的文件");
    return;
  }
  const started = await startUpload({
    file: selectedFile.value,
    module: uploadForm.module,
    remark: uploadForm.remark,
  });
  if (started) {
    uploadVisible.value = false;
    selectedFile.value = null;
  }
}

function openEdit(row: FileRecord) {
  editForm.id = row.id;
  editForm.file_name = row.file_name;
  editForm.module = row.module;
  editForm.remark = row.remark || "";
  editVisible.value = true;
}

async function handleConfirmEdit() {
  if (!editForm.file_name.trim()) {
    ElMessage.warning("请输入文件名称");
    return;
  }
  editSubmitting.value = true;
  try {
    await updateFile(editForm.id, {
      file_name: editForm.file_name.trim(),
      module: editForm.module,
      remark: editForm.remark.trim() || null,
    });
    editVisible.value = false;
  } finally {
    editSubmitting.value = false;
  }
}

function handleResumeClick(row: FileRecord) {
  if (hasLocalFile(row.id)) {
    void resumeUpload(row);
    return;
  }
  resumeTargetRow.value = row;
  resumeInputRef.value?.click();
}

function handleResumeFilePicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (file && resumeTargetRow.value) {
    void resumeUpload(resumeTargetRow.value, file);
  }
  resumeTargetRow.value = null;
}

function resolveProgressStatus(row: FileRecord) {
  if (row.upload_status === "completed") {
    return "success";
  }
  if (row.upload_status === "failed") {
    return "exception";
  }
  return undefined;
}

function resolveStatusLabel(row: FileRecord): string {
  if (row.upload_status === "completed") {
    return "已完成";
  }
  if (row.upload_status === "failed") {
    return "上传失败";
  }
  if (row.upload_status === "merging") {
    return "同步 COS 中";
  }
  if (isPaused(row.id)) {
    return "已暂停";
  }
  return `上传中 (${row.uploaded_chunks}/${row.total_chunks})`;
}

onMounted(() => {
  void fetchFiles(1);
});
</script>

<template>
  <AppQueryTableLayout>
    <template #query>
      <AppQueryPanel :model="query" @search="handleSearch" @reset="handleReset">
        <el-form-item label="文件名">
          <el-input
            v-model="query.keyword"
            placeholder="文件名称 / 备注"
            clearable
          />
        </el-form-item>
        <el-form-item label="文件类型">
          <el-select v-model="query.file_type" placeholder="全部类型" clearable>
            <el-option label="PDF" value="PDF" />
            <el-option label="Markdown (MD)" value="MD" />
            <el-option label="JS" value="JS" />
            <el-option label="Excel (XLSX/XLS)" value="XLSX" />
            <el-option label="PPT (PPTX/PPT)" value="PPTX" />
            <el-option label="Word (DOCX/DOC)" value="DOCX" />
            <el-option label="MP4" value="MP4" />
            <el-option label="PNG" value="PNG" />
            <el-option label="JPG" value="JPG" />
            <el-option label="ZIP" value="ZIP" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属模块">
          <el-select v-model="query.module" placeholder="全部模块" clearable>
            <el-option label="产品条款" value="产品条款" />
            <el-option label="费率附件" value="费率附件" />
            <el-option label="产品封面" value="产品封面" />
            <el-option label="系统文件" value="系统文件" />
          </el-select>
        </el-form-item>
        <el-form-item label="上传状态">
          <el-select v-model="query.upload_status" placeholder="全部状态" clearable>
            <el-option label="已完成" value="completed" />
            <el-option label="上传中" value="uploading" />
            <el-option label="同步 COS 中" value="merging" />
            <el-option label="上传失败" value="failed" />
          </el-select>
        </el-form-item>
      </AppQueryPanel>
    </template>

    <template #table>
      <AppTable
        :columns="columns"
        :data="records as unknown as Record<string, unknown>[]"
        :loading="loading"
        show-index
        show-pagination
        :pagination="{
          pageNum,
          pageSize,
          total,
          pageSizes: [10, 20, 50],
        }"
        empty-text="暂无文件记录，点击「上传文件」体验断点上传"
        @current-change="fetchFiles"
        @size-change="handleSizeChange"
      >
        <template #toolbar>
          <div class="file-toolbar">
            <el-button
              type="primary"
              plain
              class="app-create-button"
              :icon="Upload"
              @click="openUploadDialog"
            >
              上传文件（断点续传）
            </el-button>
            <span class="file-toolbar__tip">
              单文件最大 20MB，分片上传至 COS 并实时轮询后端进度
            </span>
          </div>
        </template>

        <template #fileName="{ row }">
          <div class="file-cell">
            <div class="file-cell__name" :title="(row as FileRecord).file_name">
              {{ (row as FileRecord).file_name }}
            </div>
            <div
              v-if="(row as FileRecord).remark"
              class="file-cell__sub"
              :title="(row as FileRecord).remark!"
            >
              {{ (row as FileRecord).remark }}
            </div>
          </div>
        </template>

        <template #fileType="{ row }">
          <el-tag size="small" effect="plain">
            {{ (row as FileRecord).file_type }}
          </el-tag>
        </template>

        <template #fileSize="{ row }">
          <span>{{ formatFileSize((row as FileRecord).file_size) }}</span>
        </template>

        <template #progress="{ row }">
          <div v-if="(row as FileRecord).id" class="file-progress">
            <div class="file-progress__bar-row">
              <el-progress
                :percentage="(row as FileRecord).upload_progress ?? 0"
                :status="resolveProgressStatus(row as FileRecord)"
                :stroke-width="8"
                :show-text="false"
                class="file-progress__bar"
              />
              <span class="file-progress__pct">
                {{ (row as FileRecord).upload_progress ?? 0 }}%
              </span>
            </div>
            <div
              class="file-progress__meta"
              :title="(row as FileRecord).error_message || ''"
            >
              <span>{{ resolveStatusLabel(row as FileRecord) }}</span>
            </div>
          </div>
        </template>

        <template #updatedAt="{ row }">
          <span>
            {{
              ((row as FileRecord).updated_at || "")
                .slice(0, 19)
                .replace("T", " ") || "-"
            }}
          </span>
        </template>

        <template #actions="{ row }">
          <div v-if="(row as FileRecord).id" class="app-table__actions">
            <el-button
              v-if="(row as FileRecord).upload_status === 'completed'"
              type="success"
              text
              @click="downloadFile(row as FileRecord)"
            >
              下载
            </el-button>
            <el-button
              v-if="
                (row as FileRecord).upload_status === 'uploading' &&
                hasLocalFile((row as FileRecord).id) &&
                !isPaused((row as FileRecord).id)
              "
              type="primary"
              text
              @click="pauseUpload(row as FileRecord)"
            >
              暂停
            </el-button>
            <el-button
              v-if="
                (row as FileRecord).upload_status === 'failed' ||
                ((row as FileRecord).upload_status === 'uploading' &&
                  (!hasLocalFile((row as FileRecord).id) ||
                    isPaused((row as FileRecord).id)))
              "
              type="primary"
              text
              @click="handleResumeClick(row as FileRecord)"
            >
              续传
            </el-button>
            <el-button
              type="primary"
              text
              @click="openEdit(row as FileRecord)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              text
              @click="removeFile(row as FileRecord)"
            >
              删除
            </el-button>
          </div>
        </template>
      </AppTable>
    </template>

    <input
      ref="resumeInputRef"
      type="file"
      class="file-hidden-input"
      @change="handleResumeFilePicked"
    />

    <AppDialogForm
      v-model="uploadVisible"
      title="上传文件（断点续传 · 最大 20MB）"
      width="540px"
      confirm-text="开始上传"
      @confirm="handleConfirmUpload"
    >
      <el-form :model="uploadForm" label-width="88px">
        <el-form-item label="选择文件" required>
          <el-upload
            drag
            :auto-upload="false"
            :show-file-list="false"
            :on-change="handleFileSelect"
            class="file-upload-box"
          >
            <el-icon class="el-icon--upload"><Upload /></el-icon>
            <div class="el-upload__text">
              将文件拖到此处，或 <em>点击选择文件</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                支持 MD / JS / Excel / PPT / Word / PDF / MP4 / 图片 / ZIP，单文件不超过 20MB；支持暂停与断点续传
              </div>
            </template>
          </el-upload>
          <div v-if="selectedFile" class="file-selected-chip">
            已选：{{ selectedFile.name }}（{{ formatFileSize(selectedFile.size) }}）
          </div>
        </el-form-item>

        <el-form-item label="所属模块">
          <el-select v-model="uploadForm.module" style="width: 100%">
            <el-option label="产品条款" value="产品条款" />
            <el-option label="费率附件" value="费率附件" />
            <el-option label="产品封面" value="产品封面" />
            <el-option label="系统文件" value="系统文件" />
          </el-select>
        </el-form-item>

        <el-form-item label="备注说明">
          <el-input
            v-model="uploadForm.remark"
            type="textarea"
            :rows="2"
            placeholder="可选：填写文件用途说明"
          />
        </el-form-item>
      </el-form>
    </AppDialogForm>

    <AppDialogForm
      v-model="editVisible"
      title="编辑文件信息"
      width="500px"
      :submit-loading="editSubmitting"
      @confirm="handleConfirmEdit"
    >
      <el-form :model="editForm" label-width="88px">
        <el-form-item label="文件名称" required>
          <el-input v-model="editForm.file_name" placeholder="请输入文件名称" />
        </el-form-item>
        <el-form-item label="所属模块">
          <el-select v-model="editForm.module" style="width: 100%">
            <el-option label="产品条款" value="产品条款" />
            <el-option label="费率附件" value="费率附件" />
            <el-option label="产品封面" value="产品封面" />
            <el-option label="系统文件" value="系统文件" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注说明">
          <el-input v-model="editForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
    </AppDialogForm>
  </AppQueryTableLayout>
</template>

<style scoped lang="scss">
.file-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;

  &__tip {
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }
}

.file-cell {
  min-width: 0;

  &__name {
    overflow: hidden;
    color: var(--app-text-main);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__sub {
    overflow: hidden;
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.file-progress {
  display: flex;
  flex-direction: column;
  gap: 3px;

  &__bar-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__bar {
    flex: 1;
    min-width: 0;
  }

  &__pct {
    flex-shrink: 0;
    min-width: 34px;
    color: var(--app-text-main);
    font-size: var(--app-font-xs);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  &__meta {
    color: var(--app-text-light);
    font-size: 11px;
    line-height: 1.2;
  }
}

.file-upload-box {
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    width: 100%;
    padding: 20px 16px;
  }
}

.file-selected-chip {
  margin-top: 8px;
  padding: 6px 10px;
  border-radius: $radius-sm;
  background: var(--app-primary-soft);
  color: var(--app-primary-strong);
  font-size: var(--app-font-xs);
  font-weight: 500;
}

.file-hidden-input {
  display: none;
}
</style>

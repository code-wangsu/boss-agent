import { onUnmounted, reactive, ref, shallowRef } from "vue";
import axios from "axios";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  DEFAULT_CHUNK_SIZE,
  MAX_FILE_SIZE_BYTES,
  completeMultipartUpload,
  deleteFileRecord,
  downloadFileBlob,
  getBatchFileProgress,
  getFileList,
  getFileProgress,
  initMultipartUpload,
  updateFileRecord,
  uploadMultipartChunk,
} from "@/api/file";
import { useUserStore } from "@/stores/user";
import type { FileRecord, FileUpdatePayload } from "@/types/system";
import { computeFileHash, triggerBlobDownload } from "@/utils/chunkUpload";

interface LocalUploadTask {
  file: File;
  controller: AbortController | null;
  paused: boolean;
}

export function useFileManager() {
  const userStore = useUserStore();

  const loading = shallowRef(false);
  const records = ref<FileRecord[]>([]);
  const total = shallowRef(0);
  const pageNum = shallowRef(1);
  const pageSize = shallowRef(10);

  const query = reactive({
    keyword: "",
    file_type: "",
    module: "",
    upload_status: "",
  });

  const localTasks = reactive(new Map<number, LocalUploadTask>());
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let pollingBusy = false;

  function stopPollingIfIdle() {
    const hasActive = records.value.some(
      (item) =>
        (item.upload_status === "uploading" ||
          item.upload_status === "merging") &&
        !localTasks.get(item.id)?.paused,
    );
    if (!hasActive && pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  async function pollActiveProgress() {
    if (pollingBusy) {
      return;
    }
    const activeIds = records.value
      .filter(
        (item) =>
          item.upload_status === "uploading" ||
          item.upload_status === "merging",
      )
      .map((item) => item.id);

    if (!activeIds.length) {
      stopPollingIfIdle();
      return;
    }

    pollingBusy = true;
    try {
      const updates = await getBatchFileProgress(activeIds);
      const map = new Map(updates.map((u) => [u.id, u]));
      records.value = records.value.map((row) => {
        const next = map.get(row.id);
        if (!next) {
          return row;
        }
        if (next.upload_status === "completed") {
          localTasks.delete(row.id);
        }
        return {
          ...row,
          upload_progress: next.upload_progress,
          upload_status: next.upload_status,
          uploaded_chunks: next.uploaded_chunks,
          total_chunks: next.total_chunks,
          uploaded_chunk_indices: next.uploaded_chunk_indices,
          cos_url: next.cos_url,
          error_message: next.error_message,
        };
      });
    } catch {
      // 轮询失败时保持当前展示，等待下一次轮询
    } finally {
      pollingBusy = false;
      stopPollingIfIdle();
    }
  }

  function ensurePolling() {
    const hasActive = records.value.some(
      (item) =>
        item.upload_status === "uploading" || item.upload_status === "merging",
    );
    if (hasActive && !pollTimer) {
      pollTimer = setInterval(() => {
        void pollActiveProgress();
      }, 1000);
    }
  }

  async function fetchFiles(targetPage = pageNum.value) {
    pageNum.value = targetPage;
    loading.value = true;
    try {
      const res = await getFileList({
        keyword: query.keyword.trim() || undefined,
        file_type: query.file_type || undefined,
        module: query.module || undefined,
        upload_status: query.upload_status || undefined,
        page: pageNum.value,
        page_size: pageSize.value,
      });
      records.value = res.items || [];
      total.value = res.total || 0;
      ensurePolling();
    } catch {
      records.value = [];
      total.value = 0;
    } finally {
      loading.value = false;
    }
  }

  async function runChunkLoop(
    fileId: number,
    file: File,
    totalChunks: number,
    uploadedIndices: number[],
  ) {
    const controller = new AbortController();
    localTasks.set(fileId, { file, controller, paused: false });
    ensurePolling();

    const uploadedSet = new Set(uploadedIndices);
    try {
      for (let idx = 0; idx < totalChunks; idx += 1) {
        if (localTasks.get(fileId)?.paused || controller.signal.aborted) {
          return;
        }
        if (uploadedSet.has(idx)) {
          continue;
        }
        const start = idx * DEFAULT_CHUNK_SIZE;
        const end = Math.min(start + DEFAULT_CHUNK_SIZE, file.size);
        const chunkBlob = file.slice(start, end);
        await uploadMultipartChunk(
          fileId,
          idx,
          chunkBlob,
          controller.signal,
        );
      }

      if (localTasks.get(fileId)?.paused || controller.signal.aborted) {
        return;
      }

      await completeMultipartUpload(fileId);
      await pollActiveProgress();
      ElMessage.success(`「${file.name}」已上传至 COS`);
    } catch (error) {
      if (axios.isCancel(error) || localTasks.get(fileId)?.paused) {
        return;
      }
      const message =
        error instanceof Error ? error.message : "分片上传失败，请点击续传重试";
      ElMessage.error(message);
      await fetchFiles();
    }
  }

  async function startUpload(payload: {
    file: File;
    module: string;
    remark?: string;
  }): Promise<boolean> {
    const { file, module, remark } = payload;
    if (file.size <= 0) {
      ElMessage.warning("上传文件不能为空");
      return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      ElMessage.warning("文件大小不能超过 20MB");
      return false;
    }

    const totalChunks = Math.max(1, Math.ceil(file.size / DEFAULT_CHUNK_SIZE));
    const fileHash = await computeFileHash(file);
    const record = await initMultipartUpload({
      file_name: file.name,
      file_size: file.size,
      content_type: file.type || "application/octet-stream",
      module,
      uploader: userStore.displayName,
      remark: remark?.trim() || null,
      file_hash: fileHash,
      total_chunks: totalChunks,
    });

    await fetchFiles(1);
    void runChunkLoop(
      record.id,
      file,
      record.total_chunks,
      record.uploaded_chunk_indices || [],
    );
    return true;
  }

  function pauseUpload(row: FileRecord) {
    const task = localTasks.get(row.id);
    if (!task) {
      return;
    }
    task.paused = true;
    task.controller?.abort();
    ElMessage.info(`已暂停「${row.file_name}」的上传`);
  }

  async function resumeUpload(row: FileRecord, selectedFile?: File) {
    const task = localTasks.get(row.id);
    const file = selectedFile || task?.file;
    if (!file) {
      ElMessage.warning("请重新选择原文件以继续断点上传");
      return;
    }
    if (file.size !== row.file_size) {
      ElMessage.warning("所选文件大小与原任务不一致，请选择原文件");
      return;
    }

    const progress = await getFileProgress(row.id);
    const uploaded = progress.uploaded_chunk_indices || [];
    if (uploaded.length >= progress.total_chunks) {
      await completeMultipartUpload(row.id);
      ensurePolling();
      await pollActiveProgress();
      return;
    }

    void runChunkLoop(row.id, file, progress.total_chunks, uploaded);
  }

  function isPaused(fileId: number): boolean {
    return Boolean(localTasks.get(fileId)?.paused);
  }

  function hasLocalFile(fileId: number): boolean {
    return Boolean(localTasks.get(fileId)?.file);
  }

  async function updateFile(id: number, data: FileUpdatePayload) {
    await updateFileRecord(id, data);
    ElMessage.success("文件信息更新成功");
    await fetchFiles();
  }

  async function removeFile(row: FileRecord) {
    await ElMessageBox.confirm(
      `确定删除文件「${row.file_name}」吗？删除后将同步移除 COS 上的文件。`,
      "删除确认",
      {
        type: "warning",
        confirmButtonText: "确定删除",
        cancelButtonText: "取消",
      },
    );
    localTasks.get(row.id)?.controller?.abort();
    localTasks.delete(row.id);
    await deleteFileRecord(row.id);
    ElMessage.success("文件及 COS 对象已删除");
    const nextPage =
      records.value.length === 1 && pageNum.value > 1
        ? pageNum.value - 1
        : pageNum.value;
    await fetchFiles(nextPage);
  }

  async function downloadFile(row: FileRecord) {
    const blob = await downloadFileBlob(row.id);
    triggerBlobDownload(blob, row.file_name);
    ElMessage.success(`开始下载「${row.file_name}」`);
  }

  onUnmounted(() => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    localTasks.forEach((task) => task.controller?.abort());
    localTasks.clear();
  });

  return {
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
  };
}

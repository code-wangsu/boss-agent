import http from "@/utils/http";
import type {
  FilePageData,
  FileProgressItem,
  FileQueryParams,
  FileRecord,
  FileUpdatePayload,
  MultipartInitPayload,
} from "@/types/system";

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
export const DEFAULT_CHUNK_SIZE = 256 * 1024;

export interface UploadedFileInfo {
  url: string;
  key: string;
  filename: string;
  size: number;
  content_type?: string | null;
}

/** 直传单个文件到后端腾讯云 COS 接口（最大 20MB） */
export function uploadFileToCos(
  file: File,
  folder = "",
): Promise<UploadedFileInfo> {
  const formData = new FormData();
  formData.append("file", file);
  if (folder) {
    formData.append("folder", folder);
  }
  return http.post<UploadedFileInfo>({
    url: "/files/upload",
    data: formData,
  });
}

/** 分页查询文件列表 */
export function getFileList(
  params: FileQueryParams = {},
): Promise<FilePageData> {
  return http.get<FilePageData>({
    url: "/files",
    params,
  });
}

/** 查询单条文件详情 */
export function getFileDetail(id: number): Promise<FileRecord> {
  return http.get<FileRecord>({
    url: `/files/${id}`,
  });
}

/** 修改文件元数据（名称、模块、备注） */
export function updateFileRecord(
  id: number,
  data: FileUpdatePayload,
): Promise<FileRecord> {
  return http.put<FileRecord>({
    url: `/files/${id}`,
    data,
  });
}

/** 删除文件记录并同步删除 COS 对象 */
export function deleteFileRecord(id: number): Promise<void> {
  return http.delete<void>({
    url: `/files/${id}`,
  });
}

/** 轮询单个文件上传进度 */
export function getFileProgress(id: number): Promise<FileProgressItem> {
  return http.get<FileProgressItem>({
    url: `/files/${id}/progress`,
    silent: true,
  });
}

/** 批量轮询多个文件上传进度 */
export function getBatchFileProgress(
  ids: number[],
): Promise<FileProgressItem[]> {
  return http.get<FileProgressItem[]>({
    url: "/files/progress",
    params: { ids: ids.join(",") },
    silent: true,
  });
}

/** 初始化断点续传任务 */
export function initMultipartUpload(
  data: MultipartInitPayload,
): Promise<FileRecord> {
  return http.post<FileRecord>({
    url: "/files/multipart/init",
    data,
  });
}

/** 上传单个分片 */
export function uploadMultipartChunk(
  fileId: number,
  chunkIndex: number,
  chunk: Blob,
  signal?: AbortSignal,
): Promise<FileProgressItem> {
  const formData = new FormData();
  formData.append("chunk_index", String(chunkIndex));
  formData.append("chunk", chunk, `part_${chunkIndex}`);
  return http.post<FileProgressItem>({
    url: `/files/multipart/${fileId}/chunk`,
    data: formData,
    signal,
    silent: true,
  });
}

/** 通知后端合并分片并同步到 COS */
export function completeMultipartUpload(
  fileId: number,
): Promise<FileProgressItem> {
  return http.post<FileProgressItem>({
    url: `/files/multipart/${fileId}/complete`,
  });
}

/** 从后端代理下载 COS 文件内容 */
export function downloadFileBlob(id: number): Promise<Blob> {
  return http.get<Blob>({
    url: `/files/${id}/download`,
    responseType: "blob",
  });
}

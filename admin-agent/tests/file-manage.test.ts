import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import ElementPlus from "element-plus";

const fileApiMocks = vi.hoisted(() => ({
  getFileList: vi.fn(),
  getBatchFileProgress: vi.fn(),
  getFileProgress: vi.fn(),
  initMultipartUpload: vi.fn(),
  uploadMultipartChunk: vi.fn(),
  completeMultipartUpload: vi.fn(),
  updateFileRecord: vi.fn(),
  deleteFileRecord: vi.fn(),
  downloadFileBlob: vi.fn(),
}));

vi.mock("@/api/file", async () => {
  const actual = await vi.importActual<typeof import("@/api/file")>("@/api/file");
  return {
    ...actual,
    getFileList: fileApiMocks.getFileList,
    getBatchFileProgress: fileApiMocks.getBatchFileProgress,
    getFileProgress: fileApiMocks.getFileProgress,
    initMultipartUpload: fileApiMocks.initMultipartUpload,
    uploadMultipartChunk: fileApiMocks.uploadMultipartChunk,
    completeMultipartUpload: fileApiMocks.completeMultipartUpload,
    updateFileRecord: fileApiMocks.updateFileRecord,
    deleteFileRecord: fileApiMocks.deleteFileRecord,
    downloadFileBlob: fileApiMocks.downloadFileBlob,
  };
});

import FileManagePage from "@/pages/system/FileManagePage.vue";

describe("FileManagePage", () => {
  it("renders file records with progress bar and polls active uploads", async () => {
    vi.useFakeTimers();
    fileApiMocks.getFileList.mockResolvedValue({
      items: [
        {
          id: 101,
          file_name: "医疗险条款.pdf",
          original_name: "医疗险条款.pdf",
          file_type: "PDF",
          content_type: "application/pdf",
          file_size: 1024 * 512,
          module: "产品条款",
          uploader: "admin",
          remark: "演示文件",
          cos_key: "",
          cos_url: "",
          upload_id: "u-1",
          file_hash: "h-1",
          total_chunks: 2,
          uploaded_chunks: 1,
          uploaded_chunk_indices: [0],
          upload_progress: 43,
          upload_status: "uploading",
          error_message: null,
          updated_at: "2026-12-03T12:00:00",
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
    });

    fileApiMocks.getBatchFileProgress.mockResolvedValue([
      {
        id: 101,
        upload_progress: 100,
        upload_status: "completed",
        uploaded_chunks: 2,
        total_chunks: 2,
        uploaded_chunk_indices: [0, 1],
        cos_url: "https://bucket.cos.ap-beijing.myqcloud.com/a.pdf",
        error_message: null,
      },
    ]);

    const wrapper = mount(FileManagePage, {
      global: {
        plugins: [ElementPlus],
      },
    });
    await flushPromises();

    expect(wrapper.text()).toContain("医疗险条款.pdf");
    expect(wrapper.text()).toContain("43%");

    await vi.advanceTimersByTimeAsync(1100);
    await flushPromises();

    expect(fileApiMocks.getBatchFileProgress).toHaveBeenCalledWith([101]);
    expect(wrapper.text()).toContain("100%");
    expect(wrapper.text()).toContain("已完成");
    expect(wrapper.text()).toContain("下载");

    wrapper.unmount();
    vi.useRealTimers();
  });
});

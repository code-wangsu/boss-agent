import unittest
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.main import app
from app.utils.cos import CosStorageClient, get_cos_client


class FileManagementCrudAndResumableTests(unittest.TestCase):
    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_resumable_upload_progress_update_download_and_delete(self) -> None:
        mock_sdk = MagicMock()
        mock_sdk.put_object.return_value = {"ETag": '"etag-full"'}

        raw_stream = MagicMock()
        raw_stream.read.return_value = b"AAAAABBBBB"
        mock_sdk.get_object.return_value = {"Body": MagicMock(get_raw_stream=lambda: raw_stream)}

        fake_cos = CosStorageClient(
            secret_id="sid",
            secret_key="skey",
            region="ap-beijing",
            bucket="demo-1250000000",
            prefix="products",
            sdk_client=mock_sdk,
        )
        app.dependency_overrides[get_cos_client] = lambda: fake_cos

        with TestClient(app) as client:
            # 1. 初始化 2 个分片
            init_resp = client.post(
                "/api/v1/files/multipart/init",
                json={
                    "file_name": "__qa_resume__.pdf",
                    "file_size": 10,
                    "content_type": "application/pdf",
                    "module": "产品条款",
                    "uploader": "QA",
                    "file_hash": "qa-hash-001",
                    "total_chunks": 2,
                },
            )
            self.assertEqual(init_resp.status_code, 200)
            file_id = init_resp.json()["data"]["id"]
            self.assertEqual(init_resp.json()["data"]["upload_progress"], 0)

            # 2. 上传第 0 片 -> 进度应更新
            c0 = client.post(
                f"/api/v1/files/multipart/{file_id}/chunk",
                data={"chunk_index": 0},
                files={"chunk": ("part_0", b"AAAAA", "application/octet-stream")},
            )
            self.assertEqual(c0.status_code, 200)
            self.assertGreater(c0.json()["data"]["upload_progress"], 0)
            self.assertEqual(c0.json()["data"]["uploaded_chunk_indices"], [0])

            # 3. 模拟断点后再次 init，应命中已有任务并返回 [0]
            resume_resp = client.post(
                "/api/v1/files/multipart/init",
                json={
                    "file_name": "__qa_resume__.pdf",
                    "file_size": 10,
                    "content_type": "application/pdf",
                    "module": "产品条款",
                    "uploader": "QA",
                    "file_hash": "qa-hash-001",
                    "total_chunks": 2,
                },
            )
            self.assertEqual(resume_resp.status_code, 200)
            self.assertEqual(resume_resp.json()["data"]["id"], file_id)
            self.assertEqual(resume_resp.json()["data"]["uploaded_chunk_indices"], [0])

            # 4. 上传第 1 片并触发合并上传 COS
            c1 = client.post(
                f"/api/v1/files/multipart/{file_id}/chunk",
                data={"chunk_index": 1},
                files={"chunk": ("part_1", b"BBBBB", "application/octet-stream")},
            )
            self.assertEqual(c1.status_code, 200)

            comp = client.post(f"/api/v1/files/multipart/{file_id}/complete")
            self.assertEqual(comp.status_code, 200)

            # 5. 轮询进度接口应已到达 100% completed
            prog = client.get(f"/api/v1/files/{file_id}/progress")
            self.assertEqual(prog.status_code, 200)
            self.assertEqual(prog.json()["data"]["upload_progress"], 100)
            self.assertEqual(prog.json()["data"]["upload_status"], "completed")

            batch_prog = client.get("/api/v1/files/progress", params={"ids": str(file_id)})
            self.assertEqual(batch_prog.status_code, 200)
            self.assertEqual(batch_prog.json()["data"][0]["upload_progress"], 100)

            # 6. 查询列表与修改元数据
            listed = client.get("/api/v1/files", params={"keyword": "__qa_resume__"})
            self.assertEqual(listed.status_code, 200)
            self.assertGreaterEqual(listed.json()["data"]["total"], 1)

            upd = client.put(
                f"/api/v1/files/{file_id}",
                json={"file_name": "__qa_renamed__.pdf", "remark": "已更新"},
            )
            self.assertEqual(upd.status_code, 200)
            self.assertEqual(upd.json()["data"]["file_name"], "__qa_renamed__.pdf")

            # 7. 下载接口返回 COS 字节流
            dl = client.get(f"/api/v1/files/{file_id}/download")
            self.assertEqual(dl.status_code, 200)
            self.assertEqual(dl.content, b"AAAAABBBBB")

            # 8. 删除记录同步调用 COS delete_object
            deleted = client.delete(f"/api/v1/files/{file_id}")
            self.assertEqual(deleted.status_code, 200)
            mock_sdk.delete_object.assert_called_once()

    def test_init_rejects_file_over_20mb(self) -> None:
        with TestClient(app) as client:
            resp = client.post(
                "/api/v1/files/multipart/init",
                json={
                    "file_name": "too_big.pdf",
                    "file_size": 20 * 1024 * 1024 + 1,
                    "module": "产品条款",
                    "total_chunks": 10,
                },
            )
            self.assertEqual(resp.status_code, 422)

    def test_allows_new_formats_and_20mb_boundary(self) -> None:
        mock_sdk = MagicMock()
        mock_sdk.put_object.return_value = {"ETag": '"etag-format"'}
        fake_cos = CosStorageClient(
            secret_id="sid",
            secret_key="skey",
            region="ap-beijing",
            bucket="demo-1250000000",
            prefix="products",
            sdk_client=mock_sdk,
        )
        app.dependency_overrides[get_cos_client] = lambda: fake_cos

        created_ids: list[int] = []
        with TestClient(app) as client:
            try:
                for ext, mime in [
                    (".md", "text/markdown"),
                    (".js", "application/javascript"),
                    (".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
                    (".pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
                    (".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
                    (".mp4", "video/mp4"),
                ]:
                    up = client.post(
                        "/api/v1/files/upload",
                        data={"module": "产品条款", "uploader": "QA"},
                        files={"file": (f"__qa_fmt__{ext}", b"hello-world", mime)},
                    )
                    self.assertEqual(up.status_code, 200, f"ext {ext} failed: {up.text}")
                    self.assertIn("url", up.json()["data"])

                boundary = client.post(
                    "/api/v1/files/multipart/init",
                    json={
                        "file_name": "__qa_20mb__.mp4",
                        "file_size": 20 * 1024 * 1024,
                        "content_type": "video/mp4",
                        "module": "产品条款",
                        "total_chunks": 10,
                    },
                )
                self.assertEqual(boundary.status_code, 200)
                created_ids.append(boundary.json()["data"]["id"])
            finally:
                for fid in created_ids:
                    client.delete(f"/api/v1/files/{fid}")


if __name__ == "__main__":
    unittest.main()

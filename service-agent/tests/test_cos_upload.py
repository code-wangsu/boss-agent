import unittest
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.main import app
from app.utils.cos import (
    CosConfigError,
    CosStorageClient,
    CosUploadError,
    get_cos_client,
)


class CosStorageClientTests(unittest.TestCase):
    def test_validate_config_raises_when_required_keys_missing(self) -> None:
        client = CosStorageClient(
            secret_id="",
            secret_key="",
            region="ap-beijing",
            bucket="",
        )
        with self.assertRaises(CosConfigError) as ctx:
            client.validate_config()
        msg = str(ctx.exception)
        self.assertIn("COS_SECRET_ID", msg)
        self.assertIn("COS_SECRET_KEY", msg)
        self.assertIn("COS_BUCKET", msg)

    def test_upload_bytes_builds_key_and_public_url(self) -> None:
        mock_sdk = MagicMock()
        mock_sdk.put_object.return_value = {"ETag": '"abc123"'}

        client = CosStorageClient(
            secret_id="sid",
            secret_key="skey",
            region="ap-beijing",
            bucket="demo-1250000000",
            prefix="products",
            sdk_client=mock_sdk,
        )

        result = client.upload_bytes(
            b"hello-cos",
            "cover.png",
            content_type="image/png",
            folder="images",
        )

        self.assertTrue(result.key.startswith("products/images/"))
        self.assertTrue(result.key.endswith(".png"))
        self.assertEqual(
            result.url,
            f"https://demo-1250000000.cos.ap-beijing.myqcloud.com/{result.key}",
        )
        self.assertEqual(result.etag, "abc123")
        self.assertEqual(result.size, 9)
        mock_sdk.put_object.assert_called_once()

    def test_upload_bytes_rejects_empty_payload(self) -> None:
        client = CosStorageClient(
            secret_id="sid",
            secret_key="skey",
            region="ap-beijing",
            bucket="demo-1250000000",
            sdk_client=MagicMock(),
        )
        with self.assertRaises(CosUploadError):
            client.upload_bytes(b"", "empty.png")


class FileUploadEndpointTests(unittest.TestCase):
    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_upload_endpoint_uses_cos_client_and_returns_url(self) -> None:
        mock_sdk = MagicMock()
        mock_sdk.put_object.return_value = {"ETag": '"etag-001"'}

        fake_client = CosStorageClient(
            secret_id="sid",
            secret_key="skey",
            region="ap-shanghai",
            bucket="insurance-1250000000",
            prefix="products",
            sdk_client=mock_sdk,
        )
        app.dependency_overrides[get_cos_client] = lambda: fake_client

        with TestClient(app) as client:
            resp = client.post(
                "/api/v1/files/upload",
                data={"folder": "images"},
                files={"file": ("banner.png", b"png-bytes", "image/png")},
            )

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertTrue(body["successful"])
        self.assertEqual(body["data"]["filename"], "banner.png")
        self.assertEqual(body["data"]["size"], 9)
        self.assertIn(
            "https://insurance-1250000000.cos.ap-shanghai.myqcloud.com/products/images/",
            body["data"]["url"],
        )

    def test_upload_endpoint_rejects_disallowed_extension(self) -> None:
        app.dependency_overrides[get_cos_client] = lambda: CosStorageClient(
            secret_id="sid",
            secret_key="skey",
            region="ap-shanghai",
            bucket="insurance-1250000000",
            sdk_client=MagicMock(),
        )

        with TestClient(app) as client:
            resp = client.post(
                "/api/v1/files/upload",
                files={"file": ("malware.exe", b"mz", "application/octet-stream")},
            )

        self.assertEqual(resp.status_code, 400)
        self.assertIn("不支持的文件类型", resp.json()["message"])


if __name__ == "__main__":
    unittest.main()

import unittest

from fastapi.testclient import TestClient

from app.main import app


class UserCrudTests(unittest.TestCase):
    def test_user_crud_and_duplicate_conflict(self) -> None:
        with TestClient(app) as client:
            created = client.post(
                "/api/v1/users",
                json={
                    "username": "__qa_user_001__",
                    "email": "qa_user_001@example.com",
                    "password": "QaPassword123!",
                    "display_name": "QA测试用户",
                    "status": "active",
                },
            )
            self.assertEqual(created.status_code, 200)
            uid = created.json()["data"]["id"]

            try:
                # 重复用户名应返回 409
                dup = client.post(
                    "/api/v1/users",
                    json={
                        "username": "__qa_user_001__",
                        "email": "qa_other@example.com",
                        "password": "QaPassword123!",
                        "status": "active",
                    },
                )
                self.assertEqual(dup.status_code, 409)

                # 分页搜索与详情
                listed = client.get(
                    "/api/v1/users",
                    params={"keyword": "__qa_user_001__"},
                )
                self.assertEqual(listed.status_code, 200)
                self.assertEqual(listed.json()["data"]["total"], 1)

                detail = client.get(f"/api/v1/users/{uid}")
                self.assertEqual(detail.status_code, 200)
                self.assertEqual(detail.json()["data"]["display_name"], "QA测试用户")

                # 更新信息与停用
                upd = client.put(
                    f"/api/v1/users/{uid}",
                    json={"display_name": "QA新名字", "password": "NewPassword456!"},
                )
                self.assertEqual(upd.status_code, 200)
                self.assertEqual(upd.json()["data"]["display_name"], "QA新名字")

                patched = client.patch(
                    f"/api/v1/users/{uid}",
                    json={"status": "disabled"},
                )
                self.assertEqual(patched.status_code, 200)
                self.assertEqual(patched.json()["data"]["status"], "disabled")
            finally:
                deleted = client.delete(f"/api/v1/users/{uid}")
                self.assertEqual(deleted.status_code, 200)

            missing = client.get(f"/api/v1/users/{uid}")
            self.assertEqual(missing.status_code, 404)


if __name__ == "__main__":
    unittest.main()

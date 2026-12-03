import unittest

from fastapi.testclient import TestClient

from app.main import app


class DicCrudTests(unittest.TestCase):
    def test_seeded_dicts_and_full_type_item_crud(self) -> None:
        with TestClient(app) as client:
            # 1. 默认初始化分类与产品分类字典数据应存在
            types_resp = client.get("/api/v1/dic/types")
            self.assertEqual(types_resp.status_code, 200)
            codes = [item["code"] for item in types_resp.json()["data"]]
            self.assertIn("product_category", codes)

            data_resp = client.get("/api/v1/dic/data/product_category")
            self.assertEqual(data_resp.status_code, 200)
            values = [item["value"] for item in data_resp.json()["data"]]
            self.assertIn("medical", values)

            # 2. 新增字典分类
            create_type = client.post(
                "/api/v1/dic/types",
                json={
                    "code": "__qa_dict_type__",
                    "name": "QA测试字典",
                    "status": "enabled",
                    "remark": "临时测试",
                },
            )
            self.assertEqual(create_type.status_code, 200)
            type_id = create_type.json()["data"]["id"]

            try:
                # 3. 修改字典分类
                upd_type = client.put(
                    f"/api/v1/dic/types/{type_id}",
                    json={"name": "QA更新字典", "status": "enabled"},
                )
                self.assertEqual(upd_type.status_code, 200)
                self.assertEqual(upd_type.json()["data"]["name"], "QA更新字典")

                # 4. 新增字典项
                create_item = client.post(
                    "/api/v1/dic/items",
                    json={
                        "dict_code": "__qa_dict_type__",
                        "label": "测试项",
                        "value": "qa_val",
                        "tag_type": "success",
                        "sort": 1,
                        "status": "enabled",
                    },
                )
                self.assertEqual(create_item.status_code, 200)
                item_id = create_item.json()["data"]["id"]

                # 5. 分页查询字典项 & 重复值校验
                list_items = client.get(
                    "/api/v1/dic/items",
                    params={"dict_code": "__qa_dict_type__", "keyword": "测试"},
                )
                self.assertEqual(list_items.status_code, 200)
                self.assertEqual(list_items.json()["data"]["total"], 1)

                dup_item = client.post(
                    "/api/v1/dic/items",
                    json={
                        "dict_code": "__qa_dict_type__",
                        "label": "重复值",
                        "value": "qa_val",
                        "sort": 2,
                        "status": "enabled",
                    },
                )
                self.assertEqual(dup_item.status_code, 409)

                # 6. 修改与删除字典项
                upd_item = client.put(
                    f"/api/v1/dic/items/{item_id}",
                    json={"label": "已修改项", "status": "disabled"},
                )
                self.assertEqual(upd_item.status_code, 200)
                self.assertEqual(upd_item.json()["data"]["label"], "已修改项")

                # 停用后 /data/ 不应返回
                enabled_only = client.get("/api/v1/dic/data/__qa_dict_type__")
                self.assertEqual(enabled_only.status_code, 200)
                self.assertEqual(enabled_only.json()["data"], [])

                del_item = client.delete(f"/api/v1/dic/items/{item_id}")
                self.assertEqual(del_item.status_code, 200)
            finally:
                # 7. 删除临时字典分类
                del_type = client.delete(f"/api/v1/dic/types/{type_id}")
                self.assertEqual(del_type.status_code, 200)


if __name__ == "__main__":
    unittest.main()

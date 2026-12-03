import http from "@/utils/http";
import type {
  DictItemPageData,
  DictItemPayload,
  DictItemQueryParams,
  DictItemRecord,
  DictTypePayload,
  DictTypeRecord,
} from "@/types/system";

/** 查询字典分类列表 */
export function getDictTypes(params?: {
  keyword?: string;
  status?: string;
}): Promise<DictTypeRecord[]> {
  return http.get<DictTypeRecord[]>({
    url: "/dic/types",
    params,
  });
}

/** 新增字典分类 */
export function createDictType(
  data: DictTypePayload & { code: string },
): Promise<DictTypeRecord> {
  return http.post<DictTypeRecord>({
    url: "/dic/types",
    data,
  });
}

/** 修改字典分类 */
export function updateDictType(
  id: number,
  data: DictTypePayload,
): Promise<DictTypeRecord> {
  return http.put<DictTypeRecord>({
    url: `/dic/types/${id}`,
    data,
  });
}

/** 删除字典分类 */
export function deleteDictType(id: number): Promise<void> {
  return http.delete<void>({
    url: `/dic/types/${id}`,
  });
}

/** 分页查询字典项列表 */
export function getDictItems(
  params: DictItemQueryParams = {},
): Promise<DictItemPageData> {
  return http.get<DictItemPageData>({
    url: "/dic/items",
    params,
  });
}

/** 查询指定字典编码下已启用的字典项（下拉消费） */
export function getDictOptions(dictCode: string): Promise<DictItemRecord[]> {
  return http.get<DictItemRecord[]>({
    url: `/dic/data/${encodeURIComponent(dictCode)}`,
    silent: true,
  });
}

/** 新增字典项 */
export function createDictItem(
  data: DictItemPayload & { dict_code: string },
): Promise<DictItemRecord> {
  return http.post<DictItemRecord>({
    url: "/dic/items",
    data,
  });
}

/** 修改字典项 */
export function updateDictItem(
  id: number,
  data: DictItemPayload,
): Promise<DictItemRecord> {
  return http.put<DictItemRecord>({
    url: `/dic/items/${id}`,
    data,
  });
}

/** 删除字典项 */
export function deleteDictItem(id: number): Promise<void> {
  return http.delete<void>({
    url: `/dic/items/${id}`,
  });
}
